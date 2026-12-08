
const main = document.querySelector("#main");
const dialog = document.querySelector("#dialog");
const live = document.querySelector("#live");
const picker = document.querySelector("#preset");
const escaped = value => String(value ?? "").replace(/[&<>"']/g, key => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[key]);
const count = number => String(number).padStart(2,"0");
const link = (text, href, kind = "") => `<a class="button ${kind}" href="${href}">${text}</a>`;
const button = (text, action, kind = "") => `<button type="button" class="button ${kind}" data-action="${action}" ${pending ? "disabled" : ""}>${text}</button>`;
const stageNames = {plan:"Camera plan", words:"Frame descriptions", board:"Illustrations"};
const projectArt = Object.freeze({"0":"railway","roof":"docks"});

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
const sceneDrafts = new Map();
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
  const recent = !libraryState ? projects.find(project=>project.scenes.length) : null;
  const featuredArt = recent && projectArt[recent.art];
  const banner = `<section class="library-banner">
    <div class="banner-copy">
      <h1>Projects</h1>
      ${!libraryState ? `${button("New project","new-project","primary hero-action")}
      <div class="library-links">${projects.length ? button("Browse library","browse","quiet") : ""}
        <p>${projects.length} saved ${projects.length===1 ? "project" : "projects"}</p></div>` : ""}
    </div>
    <img class="reel" src="assets/film-reel.webp" alt="" width="850" height="760">
  </section>`;
  if(libraryState==="offline") {
    return banner + `<section class="panel starter library-message"><h2>Projects couldn’t load</h2><p>Check that the local server is running, then try again.</p>${button("Retry","retry-library","primary")}</section>`;
  }
  if(libraryState==="loading") return banner + '<section class="panel starter library-message" aria-busy="true"><h2>Loading projects…</h2></section>';
  if(!projects.length) return banner + `<section class="panel starter library-message"><h2>No projects yet</h2><p>Create a project to add your first scene.</p></section>`;
  const featured = recent ? `<section class="featured-plate" aria-label="Featured project">
    ${featuredArt ? `<img class="plate-painting" src="assets/${featuredArt}.webp" alt="" loading="lazy">` : ""}
    <div class="plate-caption">
      <div>
        <p class="label">Featured project</p>
        <h2>${escaped(recent.title)}</h2>
      </div>
      <p class="plate-synopsis">${escaped(recent.synopsis)}</p>
      <div class="actions">
        ${link("Open project",locationOf(recent),"outline")}
        ${link("Open storyboard",locationOf(recent,recent.scenes[0],resume(recent.scenes[0])),"quiet")}
      </div>
    </div>
  </section>` : "";
  return banner + featured + `<section class="library-shelf" id="project-library" aria-labelledby="library-title">
    <div class="shelf-heading"><h2 id="library-title" tabindex="-1">Project library</h2></div>
    <div class="project-grid">${projects.map(project=>`
    <article class="project-card">
      <a class="project-tile" href="${locationOf(project)}">
        <h3>${escaped(project.title)}</h3>
        <span class="poster" aria-hidden="true">${projectArt[project.art]
          ? `<img src="assets/${projectArt[project.art]}.webp" alt="" width="360" height="360" loading="lazy">` : ""}</span>
        <span class="genre">${escaped(project.genre)}</span>
        <span class="gallery-open">Open project</span>
      </a>
      ${button("Edit project","edit-project:"+project.id,"small")}
    </article>`).join("")}</div></section>
    <footer class="library-end">${button("Back to top","top")}</footer>`;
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

function shotProgress(scene) {
  const total=scene.shots.length;
  const described=scene.shots.filter(shot=>shot.frameDescription.trim()).length;
  const illustrated=scene.shots.filter(shot=>shot.image && shot.error!=="missing").length;
  return {total,described,illustrated};
}

function sceneStatus(scene) {
  const {total,illustrated}=shotProgress(scene);
  if (!total) return "No shot plan";
  if (illustrated===total) return "Storyboard ready";
  return illustrated ? illustrated+" of "+total+" illustrated" : stageNames[resume(scene)];
}

function sceneIndex(project,current) {
  if (!project.scenes.length) return `<p>No scenes yet. Add your first scene to start a storyboard.</p>`;
  return `<ol class="scene-list">${project.scenes.map((scene,i)=>`<li>
    <a class="scene-link" href="${locationOf(project,scene)}" ${current===scene ? 'aria-current="page"' : ""}>
      <span class="scene-number" aria-label="Scene ${i+1}">${count(i+1)}</span>
      <span class="scene-link-copy"><span class="scene-name">${escaped(scene.title)}</span>
        <span class="scene-status">${sceneStatus(scene)}</span></span>
      <span class="scene-arrow" aria-hidden="true">›</span>
    </a></li>`).join("")}</ol>`;
}

function projectPage(project,scene) {
  if(scene) return sceneEditor(project,scene);
  const art=projectArt[project.art];
  return breadcrumbs(project) + `<header class="project-dossier ${art ? "with-art" : ""}">
    <div class="dossier-copy">
      <p class="label">${escaped(project.genre)}</p><h1>${escaped(project.title)}</h1><p>${escaped(project.synopsis)}</p>
      <div class="actions">${button("New scene","new-scene","primary")}${button("Edit project","edit-project:"+project.id,"quiet")}</div>
    </div>
    ${art ? `<img src="assets/${art}.webp" alt="">` : ""}
  </header>
  <section class="project-scenes" aria-labelledby="scene-index-title">
    <div class="panel-head"><h2 id="scene-index-title">Scene index</h2><p class="scene-status">${project.scenes.length} ${project.scenes.length===1 ? "scene" : "scenes"}</p></div>
    ${sceneIndex(project)}
  </section>`;
}

function sceneEditor(project,scene) {
  const number=count(project.scenes.indexOf(scene)+1);
  const draft=sceneDrafts.get(scene.id);
  const values=draft ?? scene;
  const {total,described,illustrated}=shotProgress(scene);
  const frame=scene.shots.find(shot=>shot.image && shot.error!=="missing");
  return breadcrumbs(project,scene) + `<header class="page-head scene-head">
    <div><p class="label">Scene ${number}</p><h1>${escaped(scene.title)}</h1></div>
    <div class="scene-command">
      <p id="scene-save-status" aria-live="polite">${draft ? "Unsaved changes" : "Scene saved"}</p>
      <a class="button primary" id="open-scene-board" href="${locationOf(project,scene,resume(scene))}" ${draft ? "hidden" : ""}>${total ? "Open storyboard" : "Start storyboard"}</a>
      <button type="submit" class="button primary" id="save-scene" form="scene-form" ${draft ? "" : "hidden"}>Save scene</button>
    </div>
  </header>
  <div class="scene-workspace">
    <section class="scene-script" aria-labelledby="script-title">
      <h2 id="script-title">Script</h2>
      <form id="scene-form" novalidate>
        ${field(sceneFields[0],values)}
        <div class="field-grid">${sceneFields.slice(2,4).map(item=>field(item,values)).join("")}</div>
        ${field(sceneFields[1],values)}${field(sceneFields[4],values)}
        <div class="actions">${button("Delete scene","delete-scene","danger")}</div>
      </form>
    </section>
    <aside class="scene-sidebar" aria-label="Scene navigation and storyboard status">
      <div class="scene-proof">
        <div class="scene-proof-image">${frame ? canvas(frame.art,frames[frame.art]) : framingStudy(null)}</div>
        <div class="scene-proof-copy"><h2>Storyboard</h2><p>${sceneStatus(scene)}</p>
          <dl><div><dt>Shots</dt><dd>${total}</dd></div><div><dt>Described</dt><dd>${described}</dd></div><div><dt>Illustrated</dt><dd>${illustrated}</dd></div></dl>
        </div>
      </div>
      <section class="scene-siblings">
        <div class="panel-head"><h2>Scene index</h2>${button("New scene","new-scene","outline")}</div>
        ${sceneIndex(project,scene)}
      </section>
    </aside>
  </div>`;
}

function status(shot) {
  const label = shot.error==="image" ? "Image failed" : shot.error==="regeneration" ? "Previous image kept" :
    shot.error==="missing" ? "Image missing" : shot.image ? "Illustrated" : shot.frameDescription ? "Ready to illustrate" : "Description needed";
  return `<span class="sticker">${label}</span>`;
}

function steps(project,scene,stage) {
  const {total,described,illustrated}=shotProgress(scene);
  const progress={plan:total+" "+(total===1 ? "shot" : "shots"),words:described+" of "+total+" written",board:illustrated+" of "+total+" illustrated"};
  return `<nav aria-label="Storyboard stages"><ol class="steps">${Object.entries(stageNames).map(([key,label],i)=>
    `<li><a href="${locationOf(project,scene,key)}" ${key===stage ? 'aria-current="step"' : ""}>
      <span aria-hidden="true" class="step-number">${count(i+1)}</span>
      <span><strong>${label}</strong><small>${progress[key]}</small></span>
    </a></li>`).join("")}</ol></nav>`;
}

function framingStudy(shot) {
  const size=shot?.shotSize.toLowerCase() ?? "";
  const scale=size.includes("extreme") && size.includes("close") ? "detail" :
    size.includes("close") && !size.includes("medium") ? "close" :
    size.includes("medium") ? "medium" : size.includes("full") ? "full" : shot ? "wide" : "empty";
  return `<span class="framing-study framing-${scale}" aria-hidden="true">
    <span class="frame-grid"></span><span class="frame-gate"></span>
    ${scale==="detail" ? '<span class="frame-detail"></span>' : shot ? '<span class="frame-subject"><span></span></span>' : ""}
  </span>`;
}

function cameraSpecs(shot) {
  return `<dl class="camera-specs">
    <div><dt>Framing</dt><dd>${escaped(shot.shotSize)}</dd></div>
    <div><dt>Angle</dt><dd>${escaped(shot.cameraAngle)}</dd></div>
    <div><dt>Movement</dt><dd>${escaped(shot.cameraMovement)}</dd></div>
  </dl>`;
}

function shotList(scene,stage) {
  const reviewing=stage==="words";
  return `<ol class="plan ${reviewing ? "description-plan" : "camera-plan"}">${scene.shots.map((shot,i)=>`<li class="shot-sheet">
    <div class="shot-plate">${framingStudy(shot)}<span class="shot-plate-number">${count(i+1)}</span></div>
    <div class="shot-sheet-content">
      <h3>${escaped(shot.description)}</h3>
      ${cameraSpecs(shot)}
      ${reviewing ? `<p class="frame-copy">${escaped(shot.frameDescription || "No frame description yet.")}</p>` : ""}
      ${shot.error==="description" && reviewing ? '<p class="shot-error" role="status">Description generation failed. The shared context is saved.</p>' : ""}
      <div class="actions">
        ${reviewing && !shot.frameDescription && scene.context ? button(shot.error==="description"?"Retry description":"Generate description","describe:"+shot.id,"outline") : ""}
        ${button(reviewing ? "Edit frame" : "Edit shot","edit-shot:"+shot.id,"quiet")}
      </div>
    </div></li>`).join("")}</ol>`;
}

function illustrations(project,scene, exportPrimary) {
  const active = scene.shots.find(item=>item.id===selected) ?? scene.shots[0];
  const i=scene.shots.indexOf(active);
  const {total,illustrated}=shotProgress(scene);
  const next=scene.shots.slice(i+1).concat(scene.shots.slice(0,i)).find(shot=>!shot.image || shot.error==="missing");
  const error = {image:"This image couldn’t be generated. The saved description is available for retry.",regeneration:"The replacement couldn’t be generated. The previous illustration is still available.",missing:"The saved image file couldn’t be loaded. Generate it again from the saved description."}[active.error];
  const canGenerate=Boolean(active.frameDescription.trim() && scene.context);
  const nextAction=!exportPrimary && !notice?.retry && next && active.image && !error && canGenerate;
  const generationLabel=error ? "Retry image" : active.image ? "Regenerate image" : "Generate image";
  const canAdvance=!exportPrimary && !notice?.retry;
  let command="";
  if(exportPrimary) command=button("Export report","export","primary");
  else if(nextAction) command=button("Next unfinished shot","select:"+next.id,"primary");
  else if(canAdvance) command=canGenerate ? button(generationLabel,"image:"+active.id,"primary") :
    link("Review frame descriptions",locationOf(project,scene,"words"),"primary");
  const showSecondaryGeneration=(exportPrimary || nextAction || notice?.retry) && canGenerate;
  return `<div class="board-top screening-title ${exportPrimary ? "complete" : ""}">
      <div class="coverage"><h2>Illustrations</h2><p><strong>${illustrated} of ${total}</strong> illustrated</p>
      <progress max="${total}" value="${illustrated}" aria-label="Illustration progress"></progress></div>
      <div class="actions">${command}</div>
    </div>
    <div class="frame-workbench">
    <div class="projection">${active.image && active.error!=="missing" ? canvas(active.art,frames[active.art]) :
      `<div class="projection-empty">${framingStudy(null)}<p>${active.error ? "Illustration unavailable" : "Awaiting illustration"}</p></div>`}</div>
    <section class="panel inspect" id="inspect" tabindex="-1" aria-label="Selected shot">
      <div><p class="label">Shot ${count(i+1)}</p><h3>${escaped(active.description)}</h3>
        ${cameraSpecs(active)}</div>
      <div class="inspector-description"><h4>Frame description</h4><p>${escaped(active.frameDescription || "Save a description before generating an illustration.")}</p>
      ${error ? `<p class="notice error">${error}</p>` : ""}</div>
      <div class="actions">${showSecondaryGeneration ? button(generationLabel,"image:"+active.id,"outline") : ""}
        ${button("Edit frame","edit-shot:"+active.id,"quiet")}</div>
    </section></div>
    <ol class="contact" aria-label="Select a shot">${scene.shots.map((shot,i)=>`<li class="take ${shot===active ? "active" : ""}">
      <button type="button" data-action="select:${shot.id}" aria-pressed="${shot===active}">
        <span class="take-photo">${shot.image && shot.error!=="missing" ? canvas(shot.art,"",true) : '<span class="no-frame" aria-hidden="true">No illustration</span>'}</span>
        <span class="take-title">${count(i+1)} &nbsp; ${escaped(shot.description)}</span>
      </button><div class="badge-row">${status(shot)}</div></li>`).join("")}</ol>`;
}

function storyboard(project,scene,stage) {
  const {total,described,illustrated}=shotProgress(scene);
  const active=scene.shots.find(shot=>shot.id===selected) ?? scene.shots[0];
  const exportPrimary=stage==="board" && total>0 && illustrated===total && !active?.error && !notice?.retry;
  const storyHead=`<header class="page-head board-head"><div>
    <p class="label">Scene ${count(project.scenes.indexOf(scene)+1)}</p><h1>${escaped(scene.title)}</h1>
    <p>${[scene.location,scene.timeOfDay].filter(Boolean).map(escaped).join(" / ")}</p></div>
    <div class="actions">${total && !notice?.retry && !exportPrimary ? button("Export report","export","quiet") : ""}
      ${link("Edit scene",locationOf(project,scene),"quiet")}</div></header>`;
  const message = pending ? `<p class="notice" role="status">${pending}</p>` : notice ? `<div class="notice ${notice.kind}" role="status">${notice.text} ${notice.retry ? button("Retry export",notice.retry,"primary") : ""}</div>` : "";
  const led=breadcrumbs(project,scene)+storyHead+message;
  if(!total) return led+`<section class="breakdown-plate"><div>
    <h2>Break down the scene</h2>
    <p>${scene.description.trim() ? "Create a suggested shot sequence from the saved scene action." : "Save the scene action before requesting a shot breakdown."}</p>
    ${scene.description.trim() ? button("Generate shot breakdown","breakdown","primary") : link("Edit scene",locationOf(project,scene),"primary")}</div>
    ${framingStudy(null)}</section>`;
  const base=led+steps(project,scene,stage);
  const context=scene.context && stage!=="plan" ? `<details class="context" ${stage==="words" ? "open" : ""}><summary>Shared visual context</summary><p>${escaped(scene.context)}</p></details>` : "";
  if(stage==="board") return base+context+illustrations(project,scene,exportPrimary);
  let next;
  if(!scene.context) next=button("Generate shared context","context","primary");
  else if(stage==="plan") next=link("Review frame descriptions",locationOf(project,scene,"words"),"primary");
  else if(described<total) next=button("Generate missing descriptions","describe-missing","primary");
  else next=link("Review illustrations",locationOf(project,scene,"board"),"primary");
  return base+`<div class="review-band"><div><h2>${stageNames[stage]}</h2>
    <p>${stage==="words" ? described+" of "+total+" descriptions written" : total+" "+(total===1 ? "shot" : "shots")+" in sequence"}</p></div>
    ${next}</div>`+context+shotList(scene,stage);
}

function render(focus=false) {
  const {project,scene,stage}=readRoute();
  main.dataset.view=project ? stage==="board" ? "screening" : "workspace" : "library";
  main.innerHTML=project ? stage ? storyboard(project,scene,stage) : projectPage(project,scene) : library();
  drawArtwork();
  if(focus) main.focus();
}

function announce(message) {
  live.textContent=message;
}

function validate(form) {
  form.querySelector(".error-summary")?.remove();
  const invalid = [...form.querySelectorAll("[required]")].filter(input=>!validateField(input));
  if (invalid.length) {
    const summary = document.createElement("div");
    summary.className="error-summary";
    summary.tabIndex=-1;
    summary.innerHTML=`<strong>Check the highlighted fields</strong><ul>${invalid.map(input=>
      `<li><a href="#${input.id}">${escaped(input.labels[0].textContent)}</a></li>`).join("")}</ul>`;
    summary.addEventListener("click", event=>{
      const link=event.target.closest("a");
      if(!link) return;
      event.preventDefault();
      form.querySelector(link.getAttribute("href"))?.focus();
    });
    form.prepend(summary);
    summary.focus();
  }
  return !invalid.length;
}

function validateField(input) {
  const invalid=input.required && !input.value.trim();
  const message=input.form.querySelector("#error-"+input.name);
  message.hidden=!invalid;
  message.textContent=invalid ? "Enter "+input.labels[0].textContent.toLowerCase()+"." : "";
  if(invalid) input.setAttribute("aria-invalid","true");
  else input.removeAttribute("aria-invalid");
  return !invalid;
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
    case "browse":
      document.querySelector("#library-title")?.focus({preventScroll:true});
      return document.querySelector("#project-library")?.scrollIntoView();
    case "top":
      main.focus({preventScroll:true});
      return window.scrollTo(0,0);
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
        projects.find(item=>item.id===id)?.scenes.forEach(scene=>sceneDrafts.delete(scene.id));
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
        sceneDrafts.delete(scene.id);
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
    case "select": {
      const fromInspector=document.activeElement?.closest("#inspect, .screening-title");
      selected=id;
      render();
      if(fromInspector || matchMedia("(max-width: 820px)").matches) document.querySelector("#inspect").focus();
      else main.querySelector('.contact [data-action="select:'+id+'"]').focus();
      return;
    }
    case "image":
      return operation(shot.image?"Regenerating the selected image…":"Generating the selected image…",()=>{shot.image=true;delete shot.error;});
    case "export":
      return operation("Writing report…",()=>{notice={kind:"saved",text:"Sample report saved at <code>exports/"+scene.id+"-preview.txt</code>."};});
  }
}

function preview(preset) {
  ++serial;
  projects=initialProjects();
  sceneDrafts.clear();
  selected="";
  notice=null;
  pending="";
  libraryState="";
  if(preset==="empty") projects=[];
  if(["offline","loading"].includes(preset)) libraryState=preset;
  if(["library","empty","offline","loading"].includes(preset)) return navigate("#projects");
  const project=projects[0], scene=project.scenes[0];
  if(preset==="project") return navigate(locationOf(project));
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
main.addEventListener("input",event=>{
  const form=event.target.form;
  if(form?.id!=="scene-form") return;
  const {scene}=readRoute();
  const values=Object.fromEntries(new FormData(form));
  const dirty=Object.keys(values).some(key=>values[key]!==scene[key]);
  if(dirty) sceneDrafts.set(scene.id,values);
  else sceneDrafts.delete(scene.id);
  document.querySelector("#open-scene-board").hidden=dirty;
  document.querySelector("#save-scene").hidden=!dirty;
  const status=document.querySelector("#scene-save-status");
  const message=dirty ? "Unsaved changes" : "Scene saved";
  if(status.textContent!==message) status.textContent=message;
});
main.addEventListener("submit",event=>{
  if(event.target.id!=="scene-form") return;
  event.preventDefault();
  if(!validate(event.target)) return;
  const {scene}=readRoute();
  Object.assign(scene,Object.fromEntries(new FormData(event.target)));
  sceneDrafts.delete(scene.id);
  render();
  announce("Scene saved.");
  document.querySelector("#open-scene-board").focus({preventScroll:true});
});
dialog.addEventListener("close",()=>{if(returnFocus?.isConnected && !dialog.open) returnFocus.focus();});
document.addEventListener("focusout",event=>{
  if(event.target.matches(".field [required]")) validateField(event.target);
});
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
