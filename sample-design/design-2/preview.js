
const main = document.querySelector("#main");
const dialog = document.querySelector("#dialog");
const live = document.querySelector("#live");
const picker = document.querySelector("#preset");
const escaped = value => String(value ?? "").replace(/[&<>"']/g, key => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[key]);
const count = number => String(number).padStart(2,"0");
const link = (text, href, kind = "") => `<a class="button ${kind}" href="${href}">${text}</a>`;
const button = (text, action, kind = "") => `<button type="button" class="button ${kind}" data-action="${action}" ${pending ? "disabled" : ""}>${text}</button>`;
const stageNames = {plan:"Camera plan", words:"Frame descriptions", board:"Illustrations"};

const projectFields = [["title","Title"],["genre","Genre"],["synopsis","Synopsis","multiline"]];
const sceneFields = [["title","Scene title"],["description","Scene action","multiline"],["location","Location"],["timeOfDay","Time of day"],["dialogue","Dialogue (optional)","optional"]];
const cameraFields = [["description","Shot action","multiline"],["shotSize","Shot size"],["cameraAngle","Camera angle"],["cameraMovement","Camera movement"]];
const sample = [
  ["Establish the platform","Wide","Eye level","Locked off","Show the empty platform in deep perspective. Hold Mina beneath the yellow clock as the train appears on the right."],
  ["Mina hears the train","Medium close-up","Profile","Slow push","Keep Mina’s orange jacket against the cool blue station. She looks right as light from the train catches her cheek."],
  ["The ticket in her hand","Extreme close-up","High angle","Locked off","Frame the yellow ticket between Mina’s fingers. The concrete platform cuts diagonally behind her hand."],
  ["Mina steps toward the doors","Full shot","Eye level","Locked off","Center Mina between the red train doors. Let the bright carriage make a clean rectangle behind her."]
];
const visualContext = "Mina has short dark hair and an orange work jacket. Use cool blue station tile, warm yellow light and a red train. Keep the linework bold and the shadows flat.";
let selected = "";
let pending = "";
let notice;
let serial = 0;
let libraryState = "";
let returnFocus;
let projects = initialProjects();

function makeShots(scene) {
  return sample.map(([description,shotSize,cameraAngle,cameraMovement], art) => ({
    id:scene.id+"-"+art, description, shotSize, cameraAngle, cameraMovement, art, frameDescription:"", image:false
  }));
}

function initialProjects() {
  const station = {id:"platform",title:"The platform",location:"Station platform",timeOfDay:"Late night",
    description:"Mina waits under the platform clock. The lights flicker as the last train rounds the bend. She checks the ticket in her hand and steps toward the doors.",
    dialogue:"",context:visualContext};
  station.shots = makeShots(station);
  station.shots.forEach(item => {
    item.frameDescription=sample[item.art][4];
    item.image=true;
  });
  return [
    {id:"last-train",title:"Last Train",genre:"Short drama",synopsis:"A late shift leaves Mina with one train home.",art:"0",scenes:[
      station,
      {id:"carriage",title:"Inside the carriage",location:"Train carriage",timeOfDay:"Late night",description:"Mina finds a seat beside a fogged window.",dialogue:"",context:"",shots:[]}
    ]},
    {id:"rooftops",title:"Rooftop Radio",genre:"Short comedy",synopsis:"Two neighbours try to catch a voice on the other end of the dial.",art:"roof",scenes:[]}
  ];
}

function readRoute() {
  const [,projectId,sceneId,stage] = location.hash.replace(/^#\/?/,"").split("/");
  const project = projects.find(entry => entry.id===projectId);
  const scene=project?.scenes.find(entry => entry.id===sceneId);
  return {project,scene,stage:scene && Object.hasOwn(stageNames,stage) ? stage : ""};
}

function locationOf(project,scene,stage) {
  return "#projects" + (project ? "/"+project.id : "") + (scene ? "/"+scene.id : "") + (stage ? "/"+stage : "");
}

function navigate(href) {
  if(location.hash===href) render(true);
  else location.hash=href;
}

function resume(scene) {
  if (!scene.shots.length || !scene.context) return "plan";
  return scene.shots.some(item=>!item.frameDescription.trim()) ? "words" : "board";
}

function canvas(art,name="",cover=false) {
  return `<canvas data-art="${art}" width="640" height="400" ${cover ? 'aria-hidden="true"' : `role="img" aria-label="${escaped(name)}"`}></canvas>`;
}

function library() {
  const banner = `<section class="library-banner">
    <div class="banner-copy"><h1>Projects</h1>
    ${!libraryState ? button('New project <span class="symbol" aria-hidden="true">+</span>',"new-project","primary") : ""}</div>
    <canvas class="lens" data-art="lens" width="835" height="560" aria-hidden="true"></canvas></section>`;
  if(libraryState==="offline") {
    return banner + `<section class="panel starter library-message"><h2>Projects couldn’t load</h2><p>Check that the local server is running, then try again.</p>${button("Retry","retry-library","primary")}</section>`;
  }
  if(libraryState==="loading") return banner + '<section class="panel starter library-message" aria-busy="true"><h2>Loading projects…</h2></section>';
  if(!projects.length) return banner + `<section class="panel starter library-message"><h2>No projects yet</h2><p>Create a project to add your first scene.</p></section>`;
  return banner + `<div class="library-shelf" aria-label="Saved projects">${projects.map(project=>`
    <article class="project-card">
      <div class="poster" aria-hidden="true">${project.art!==undefined ? canvas(project.art,"",true) : ""}</div>
      <div class="project-summary"><h2><a href="${locationOf(project)}">${escaped(project.title)}</a></h2>
        <p>${escaped(project.synopsis)}</p></div>
      <span class="genre">${escaped(project.genre)}</span>
      <div class="actions">${link("Open project",locationOf(project),"primary")}${button("Edit","edit-project:"+project.id,"small")}</div>
    </article>`).join("")}</div>`;
}

function breadcrumbs(project,scene) {
  return `<nav class="crumb" aria-label="Breadcrumb"><a href="#projects">Projects</a><span aria-hidden="true">/</span>
    ${scene ? `<a href="${locationOf(project)}">${escaped(project.title)}</a><span aria-hidden="true">/</span><span>${escaped(scene.title)}</span>` : `<span>${escaped(project.title)}</span>`}
    </nav>`;
}

function field([key,label,type], values) {
  const multiline = type==="multiline" || type==="optional";
  const attributes=`id="field-${key}" name="${key}" aria-describedby="error-${key}" ${type==="optional" ? "" : "required"}`;
  return `<div class="field ${key==="description" ? "scene-action" : ""}"><label for="field-${key}">${label}</label>
    ${multiline ? `<textarea ${attributes}>${escaped(values[key])}</textarea>` : `<input ${attributes} value="${escaped(values[key])}">`}
    <span hidden class="field-error" id="error-${key}"></span></div>`;
}

function projectPage(project,scene) {
  const sceneIndex=scene ? project.scenes.indexOf(scene)+1 : 0;
  return breadcrumbs(project) + `<header class="page-head">
    <div><h1>${escaped(project.title)}</h1><p>${escaped(project.synopsis)}</p></div>${button("Edit project","edit-project:"+project.id)}
  </header>
  <div class="split">
    <section class="panel lavender">
      <div class="panel-head"><h2>Scenes</h2>${button("New scene","new-scene","small")}</div>
      ${project.scenes.length ? `<ol class="scene-list">${project.scenes.map((item,i)=>`<li>
        <a class="scene-link" href="${locationOf(project,item)}" ${scene===item ? 'aria-current="page"' : ""}><span>${count(i+1)}</span> ${escaped(item.title)}</a></li>`).join("")}</ol>` : `<p>No scenes yet.</p>`}
    </section>
    ${scene ? `<section class="panel">
      <div class="panel-head"><h2>Scene ${count(sceneIndex)}</h2>${link(scene.shots.length ? "Open storyboard" : "Start storyboard",locationOf(project,scene,resume(scene)),"primary")}</div>
      ${notice ? `<p class="notice saved" role="status">${notice}</p>` : ""}
      <form id="scene-form" novalidate>
        ${field(sceneFields[0],scene)}${field(sceneFields[1],scene)}
        <div class="field-grid">${sceneFields.slice(2,4).map(item=>field(item,scene)).join("")}</div>${field(sceneFields[4],scene)}
        <div class="actions"><button type="submit" class="button primary">Save scene</button>
          ${button("Delete scene","delete-scene","danger")}</div>
      </form>
    </section>` : `<section class="panel starter"><h2>${project.scenes.length ? "Open a scene" : "Add your first scene"}</h2><p>${project.scenes.length ? "Choose a scene to edit the script or open its storyboard." : "Start with the scene’s action, location and time of day."}</p></section>`}
  </div>`;
}

function status(shot) {
  const label = shot.error==="image" ? "Image failed" : shot.error==="regeneration" ? "Previous image kept" :
    shot.error==="missing" ? "Image missing" : shot.image ? "Illustrated" : shot.frameDescription ? "Ready to illustrate" : "Description needed";
  return `<span class="sticker">${label}</span>`;
}

function steps(project,scene,stage) {
  return `<nav aria-label="Storyboard stages"><ol class="steps">${Object.entries(stageNames).map(([key,label],i)=>
    `<li><a href="${locationOf(project,scene,key)}" ${key===stage ? 'aria-current="step"' : ""}><span aria-hidden="true" class="step-number">${i+1}</span>${label}</a></li>`).join("")}</ol></nav>`;
}

function shotList(scene,stage) {
  return `<ol class="plan">${scene.shots.map((shot,i)=>`<li>
    <span class="plan-n" aria-label="Shot ${i+1}">${count(i+1)}</span>
    <div><h3>${escaped(shot.description)}</h3><p>${[shot.shotSize,shot.cameraAngle,shot.cameraMovement].map(escaped).join(" / ")}</p>
      ${stage==="words" ? `<p class="frame-copy">${escaped(shot.frameDescription || "No frame description yet.")}</p>` : ""}
      ${shot.error==="description" && stage==="words" ? '<p role="status">Description generation failed. The shared context is saved.</p>' : ""}
    </div><div class="actions">
      ${stage==="words" && !shot.frameDescription && scene.context ? button(shot.error==="description"?"Retry description":"Generate description","describe:"+shot.id,"small") : ""}
      ${button(stage==="words" ? "Edit frame" : "Edit shot","edit-shot:"+shot.id,"small")}
    </div></li>`).join("")}</ol>`;
}

function illustrations(project,scene) {
  const active = scene.shots.find(item=>item.id===selected) ?? scene.shots[0];
  const available = scene.shots.filter(item=>item.image && item.error!=="missing").length;
  const error = {image:"This image couldn’t be generated. The saved description is available for retry.",regeneration:"The replacement couldn’t be generated. The previous illustration is still available.",missing:"The saved image file couldn’t be loaded. Generate it again from the saved description."}[active.error];
  return `<div class="board-top"><h2>${available} of ${scene.shots.length} illustrated</h2></div>
    <div class="frame-workbench"><ol class="contact">${scene.shots.map((shot,i)=>`<li class="take ${shot===active ? "active" : ""}">
      <div class="take-photo">${shot.image && shot.error!=="missing" ? canvas(shot.art,frames[shot.art]) : '<span class="no-frame">No illustration</span>'}</div>
      <button type="button" data-action="select:${shot.id}" aria-pressed="${shot===active}">${count(i+1)} &nbsp; ${escaped(shot.description)}</button>
      <div class="badge-row">${status(shot)}</div></li>`).join("")}</ol>
    <section class="panel sky inspect" id="inspect" tabindex="-1" aria-label="Selected shot">
      <div><p>Shot ${count(scene.shots.indexOf(active)+1)}</p><h3>${escaped(active.description)}</h3>
        <dl><div><dt>Size</dt><dd>${escaped(active.shotSize)}</dd></div><div><dt>Angle</dt><dd>${escaped(active.cameraAngle)}</dd></div>
        <div><dt>Movement</dt><dd>${escaped(active.cameraMovement)}</dd></div></dl></div>
      <div><h3>Frame description</h3><p>${escaped(active.frameDescription || "Save a description before generating an illustration.")}</p>
      ${error ? `<p class="notice error">${error}</p>` : ""}</div>
      <div class="actions">${active.frameDescription.trim() && scene.context ?
        button(error ? "Retry image" : active.image ? "Regenerate image" : "Generate image","image:"+active.id,"primary") :
        link("Review frame descriptions",locationOf(project,scene,"words"),"primary")}${button("Edit frame","edit-shot:"+active.id)}</div>
    </section></div>`;
}

function storyboard(project,scene,stage) {
  const storyHead=`<header class="page-head board-head"><div><h1>${escaped(scene.title)}</h1>
    <p>${[scene.location,scene.timeOfDay].filter(Boolean).map(escaped).join(" / ")}</p></div>
    <div class="actions">${link("Edit scene",locationOf(project,scene))}${scene.shots.length ? button("Export report","export") : ""}</div></header>`;
  const message = pending ? `<p class="notice" role="status">${pending}</p>` : notice ? `<div class="notice ${notice.kind}" role="status">${notice.text} ${notice.retry ? button("Retry export",notice.retry) : ""}</div>` : "";
  const led=breadcrumbs(project,scene)+storyHead+message;
  if(!scene.shots.length) return led+`<section class="panel starter"><h2>Break down the scene</h2>
    <p>${scene.description.trim() ? "Create a suggested shot sequence from the saved scene action." : "Save the scene action before requesting a shot breakdown."}</p>
    ${scene.description.trim() ? button("Generate shot breakdown","breakdown","primary") : link("Edit scene",locationOf(project,scene),"primary")}</section>`;
  const base=led+steps(project,scene,stage);
  const context = scene.context && stage!=="plan" ? `<details class="context"><summary>Shared visual context</summary><p>${escaped(scene.context)}</p></details>` : "";
  if(stage==="board") return base+context+illustrations(project,scene);
  let next;
  if(!scene.context) next=button("Generate shared context","context","primary");
  else if(stage==="plan") next=link("Review frame descriptions",locationOf(project,scene,"words"),"primary");
  else if(scene.shots.some(shot=>!shot.frameDescription.trim())) next=button("Generate missing descriptions","describe-missing","primary");
  else next=link("Review illustrations",locationOf(project,scene,"board"),"primary");
  return base+context+`<div class="board-top"><h2>${stageNames[stage]}</h2>${next}</div>`+shotList(scene,stage);
}

function render(focus=false) {
  const {project,scene,stage}=readRoute();
  main.innerHTML=project ? stage ? storyboard(project,scene,stage) : projectPage(project,scene) : library();
  drawArtwork();
  if(focus) main.focus();
}

function announce(message) {
  live.textContent=message;
}

function validate(form) {
  let firstInvalid;
  for(const input of form.querySelectorAll("[required]")) {
    const invalid = !input.value.trim();
    const message=form.querySelector("#error-"+input.name);
    message.hidden=!invalid;
    message.textContent=invalid ? "Enter "+input.labels[0].textContent.toLowerCase()+"." : "";
    if(invalid) {
      input.setAttribute("aria-invalid","true");
      firstInvalid ??=input;
    } else input.removeAttribute("aria-invalid");
  }
  firstInvalid?.focus();
  return !firstInvalid;
}

function modal(title,contents,confirm) {
  returnFocus=document.activeElement;
  dialog.innerHTML=`<h2 id="dialog-title">${title}</h2>${contents}`;
  dialog.querySelector("[data-close]").onclick=()=>dialog.close();
  dialog.querySelector("form").onsubmit=event=>{
    event.preventDefault();
    if(!validate(event.currentTarget)) return;
    const values=Object.fromEntries(new FormData(event.currentTarget));
    dialog.close();
    confirm(values);
  };
  dialog.showModal();
}

function edit(title,fields,record,save,deleteAction="") {
  modal(title,`<form novalidate>${fields.map(item=>field(item,record)).join("")}
    <div class="actions">${deleteAction ? `<button type="button" class="button danger" id="remove-record">Delete</button>` : ""}
    <button type="button" class="button" data-close>Cancel</button><button type="submit" class="button primary">Save</button></div></form>`,save);
  if(deleteAction) dialog.querySelector("#remove-record").onclick=()=>{
    dialog.close();
    action(deleteAction);
  };
}

function remove(noun,copy,perform) {
  modal("Delete "+noun+"?",`<form><p>${copy}</p><div class="actions">
    <button type="button" class="button" data-close autofocus>Cancel</button>
    <button type="submit" class="button danger">Delete ${noun}</button>
    </div></form>`,perform);
}

function operation(message,complete) {
  if(pending) return;
  const request=++serial;
  pending=message;
  notice=null;
  render();
  announce(message);
  setTimeout(()=>{
    if(request!==serial) return;
    pending="";
    complete();
    render();
    announce("Preview updated.");
  },380);
}

function action(command) {
  const {project,scene,stage}=readRoute();
  const [type,id]=command.split(":");
  const shot=scene?.shots.find(item=>item.id===id);
  switch(type) {
    case "retry-library": libraryState=""; return render(true);
    case "new-project":
      return edit("New project",projectFields,{},values=>{
        const entry={...values,id:"project-"+ ++serial,scenes:[]};
        projects.push(entry);
        navigate(locationOf(entry));
      });
    case "edit-project": {
      const entry=projects.find(item=>item.id===id);
      return edit("Edit project",projectFields,entry,values=>{Object.assign(entry,values);render(true);},"delete-project:"+id);
    }
    case "delete-project":
      return remove("project","Its scenes and shots will also be deleted.",()=>{
        projects=projects.filter(item=>item.id!==id);
        navigate("#projects");
      });
    case "new-scene":
      return edit("New scene",sceneFields,{},values=>{
        const entry={...values,id:"scene-"+ ++serial,context:"",shots:[]};
        project.scenes.push(entry);
        navigate(locationOf(project,entry));
      });
    case "delete-scene":
      return remove("scene","Its shots will also be deleted.",()=>{
        project.scenes=project.scenes.filter(item=>item!==scene);
        navigate(locationOf(project));
      });
    case "edit-shot":
      return edit(stage==="plan" ? "Edit shot" : "Edit frame",stage==="plan" ? cameraFields : [...cameraFields,["frameDescription","Frame description","optional"]],shot,values=>{
        Object.assign(shot,values);
        render(true);
      },"delete-shot:"+id);
    case "delete-shot":
      return remove("shot","The remaining shots will be renumbered in order.",()=>{
        scene.shots=scene.shots.filter(item=>item!==shot);
        selected="";
        render(true);
      });
    case "breakdown": return operation("Generating shot breakdown…",()=>{scene.shots=makeShots(scene);});
    case "context":
      return operation("Generating shared context…",()=>{
        scene.context=visualContext;
        navigate(locationOf(project,scene,"words"));
      });
    case "describe": return operation("Generating frame description…",()=>{shot.frameDescription=sample[shot.art][4];delete shot.error;});
    case "describe-missing":
      return operation("Generating missing descriptions…",()=>{
        scene.shots.filter(item=>!item.frameDescription.trim()).forEach(item=>{
          item.frameDescription=sample[item.art][4];delete item.error;
        });
      });
    case "select":
      selected=id;
      render();
      if(matchMedia("(max-width: 920px)").matches) document.querySelector("#inspect").focus();
      else main.querySelector('[data-action="select:'+id+'"]').focus();
      return;
    case "image":
      return operation(shot.image?"Regenerating the selected image…":"Generating the selected image…",()=>{shot.image=true;delete shot.error;});
    case "export":
      return operation("Writing report…",()=>{notice={kind:"saved",text:"Sample report saved at <code>exports/"+scene.id+"-preview.txt</code>."};});
  }
}

function preview(preset) {
  ++serial;
  projects=initialProjects();
  selected="";
  notice=null;
  pending="";
  libraryState="";
  if(preset==="empty") projects=[];
  if(["offline","loading"].includes(preset)) libraryState=preset;
  if(["library","empty","offline","loading"].includes(preset)) return navigate("#projects");
  const project=projects[0], scene=project.scenes[0];
  if(preset==="scene") return navigate(locationOf(project,scene));
  if(["start","breakdown-error"].includes(preset)) {scene.shots=[];scene.context="";}
  if(["plan","context-error"].includes(preset)) {scene.context="";scene.shots.forEach(item=>{item.frameDescription="";item.image=false;});}
  if(["words","description-error"].includes(preset)) scene.shots.forEach(item=>{item.image=false;});
  if(preset==="description-error") {
    scene.shots[1].frameDescription="";
    scene.shots[1].error="description";
  }
  if(preset==="partial") {
    scene.shots[2].image=false;
    scene.shots[2].error="image";
    selected=scene.shots[2].id;
    scene.shots[3].image=false;
  }
  if(preset==="regeneration") scene.shots[0].error="regeneration";
  if(preset==="missing") scene.shots[0].error="missing";
  const routes={
    start:"plan","breakdown-error":"plan","context-error":"plan","description-error":"words"
  };
  const destination=locationOf(project,scene,routes[preset] ?? (Object.hasOwn(stageNames,preset) ? preset : "board"));
  const errors={
    "breakdown-error":{kind:"error",text:"The breakdown failed. Your scene is saved. Check the scene action or try generating the breakdown again."},
    "context-error":{kind:"error",text:"Shared visual context couldn’t be generated. Your camera plan is saved."},
    "export-error":{kind:"error",text:"The report couldn’t be written. Check the application data folder and try again.",retry:"export"}
  };
  if(errors[preset]) {
    history.replaceState(null,"",destination);
    notice=errors[preset];
    return render(true);
  }
  navigate(destination);
}

main.addEventListener("click",event=>{
  const control=event.target.closest("[data-action]");
  if(control) action(control.dataset.action);
});
main.addEventListener("submit",event=>{
  if(event.target.id!=="scene-form") return;
  event.preventDefault();
  if(!validate(event.target)) return;
  const {scene}=readRoute();
  Object.assign(scene,Object.fromEntries(new FormData(event.target)));
  notice="Scene saved.";
  render();
  document.querySelector("#field-title").focus({preventScroll:true});
});
dialog.addEventListener("close",()=>{if(returnFocus?.isConnected && !dialog.open) returnFocus.focus();});
picker.addEventListener("change",()=>{
  const value=picker.value;
  picker.value="";
  if(value) preview(value);
});
window.addEventListener("hashchange",()=>{
  pending="";
  notice=null;
  ++serial;
  render(true);
});
render();
