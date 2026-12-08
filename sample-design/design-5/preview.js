const main = document.querySelector("#main");
const modal = document.querySelector("#modal");
const statusBox = document.querySelector("#status");
const storageKey = "framebyframe-design-5-v1";
const number = value => String(value).padStart(2, "0");
const escape = value => String(value ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const projectFields = [["title", "Project title"], ["genre", "Genre"], ["synopsis", "Synopsis", "textarea"]];
const sceneFields = [["title", "Scene title"], ["description", "Scene action", "textarea"],
  ["location", "Location"], ["timeOfDay", "Time of day"], ["dialogue", "Dialogue (optional)", "textarea", true]];
const shotFields = [["description", "Shot action", "textarea"], ["size", "Shot size", ["Wide", "Medium", "Close-up", "Extreme close-up"]],
  ["angle", "Camera angle", ["Eye level", "High angle", "Low angle", "Overhead"]],
  ["movement", "Movement", ["Static", "Pan", "Tilt", "Dolly in", "Tracking"]]];
const sampleContext = "Mina wears a vermilion work jacket and has short dark hair. The station is tiled in blue. Keep the train red, the platform cool and the practical lights warm. Use flat, graphic shadows.";
const sampleShots = [
  ["The train approaches the platform.", "Wide", "Eye level", "Static", "Leave open space on the right for the red train. Mina waits beneath the clock, small against the platform and the cool blue walls."],
  ["Mina turns toward the sound.", "Medium", "Eye level", "Pan", "Frame Mina in right-facing profile. Blue tile and a warm station sign sit behind her. A thin band of light catches the collar of her jacket."],
  ["She turns the ticket in her hands.", "Close-up", "Overhead", "Static", "Isolate Mina’s hands and the yellow ticket. Her thumb covers the printed date. The platform floor falls into diagonal shadows."],
  ["Mina steps through the open doors.", "Wide", "Low angle", "Tracking", "Look from behind Mina as she steps into the pool of light inside the train. The open doors make a frame around her vermilion jacket."]
];

function seed() {
  const firstScene = {
    id: "platform", title: "The platform", location: "Railway station", timeOfDay: "Night",
    description: "Mina waits alone under the platform clock. A train comes into view and its brakes cut through the quiet. She turns a yellow ticket in her hands, then steps into the carriage.",
    dialogue: "", context: sampleContext,
    shots: sampleShots.map(([description, size, angle, movement, frame], index) => ({
      id: `platform-${index}`, description, size, angle, movement, frame, art: String(index),
      image: index !== 2, failed: index === 2, revision: 0
    }))
  };
  const secondScene = {
    id: "carriage", title: "Inside the carriage", location: "Train carriage", timeOfDay: "Night",
    description: "Mina enters the carriage. She takes an empty seat by the window. She watches the lights drift past her reflection.",
    dialogue: "MINA: Keep going.", context: "", shots: []
  };
  return [
    { id: "last-train", title: "Last Train", genre: "Drama", cover: "train",
      synopsis: "A woman on the last service of the night must decide whether to leave the city before morning.", scenes: [firstScene, secondScene] },
    { id: "blue-hour", title: "Blue Hour", genre: "Mystery", cover: "docks",
      synopsis: "An overnight radio operator catches a voice that seems to know exactly where she is.", scenes: [] }
  ];
}

function restore() {
  try {
    const raw = localStorage.getItem(storageKey);
    const saved = raw && JSON.parse(raw);
    if (Array.isArray(saved)) return saved;
  } catch { /* This preview also works with in-memory state. */ }
  return seed();
}

let projects = restore();
let selection = "";
let pending = "";
let toastTimer;
let submitDialog;
let focusOrigin;

function persist(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(projects));
    notice(message);
  } catch {
    notice(`${message} Browser storage is unavailable. Changes last for this session.`);
  }
}

function notice(message) {
  clearTimeout(toastTimer);
  statusBox.textContent = message;
  toastTimer = setTimeout(() => { statusBox.textContent = ""; }, 5000);
}

function route() {
  const [, projectId, sceneId, view] = (location.hash || "#projects").split("/");
  const project = projects.find(entry => entry.id === projectId);
  const scene = project?.scenes.find(entry => entry.id === sceneId);
  return { project, scene, view, missing: Boolean((projectId && !project) || (sceneId && !scene)) };
}

function url(project, scene, view) {
  return ["#projects", project?.id, scene?.id, view].filter(Boolean).join("/");
}

function resume(scene) {
  if (!scene.shots.length) return "breakdown";
  if (scene.shots.some(shot => shot.image || shot.failed)) return "board";
  if (scene.context) return "descriptions";
  return "plan";
}

const arrow = '<span aria-hidden="true">↗</span>';
const button = (label, action, variant = "") => `<button type="button" class="button ${variant}" data-action="${action}"${pending ? " disabled" : ""}>${label}</button>`;
const link = (label, href, variant = "") => `<a class="button ${variant}" href="${href}">${label}</a>`;

function cover(project) {
  if (project.cover === "docks") return '<img src="assets/docks.webp" alt="Lantern-lit docks at night">';
  if (project.cover === "train") return '<canvas width="640" height="400" data-art="0" aria-hidden="true"></canvas>';
  return '<div class="blank-cover" aria-hidden="true"><span class="mark"></span></div>';
}

function imageOf(shot, extraClass = "") {
  const tone = shot.revision % 2 ? "alternate" : "";
  return `<canvas class="${extraClass} ${tone}" width="640" height="400" data-art="${shot.art}" role="img" aria-label="${escape(shot.description)}"></canvas>`;
}

function library() {
  return `<section class="stage" aria-labelledby="opening-title">
    <div class="stage-copy">
      <h1 id="opening-title">From scene<br>to screen.</h1>
      <p>Plan the shots. See your scene take shape.</p>
      <div class="hero-actions">${button('+ New project', 'new-project', 'white')}${link('Browse projects ↓', '#library', 'on-stage')}</div>
    </div>
    <div class="hero-object" aria-hidden="true"></div>
  </section>
  <section class="wrap library" id="library" aria-labelledby="library-title">
    <div class="section-heading"><h2 id="library-title">Your projects</h2><span class="project-count">${number(projects.length)}</span></div>
    <div class="project-grid">
      ${projects.map(project => `<a class="project-card" href="${url(project)}">
        <div class="cover">${cover(project)}</div>
        <div class="project-label"><div><h3>${escape(project.title)}</h3>
        <p>${escape(project.genre)} <span>·</span> ${project.scenes.length} ${project.scenes.length === 1 ? "scene" : "scenes"}</p></div>${arrow}</div>
      </a>`).join("")}
      <button class="project-card add-card" data-action="new-project"><span class="plus" aria-hidden="true">+</span> New project</button>
    </div>
    ${projects.length ? "" : "<p>Create a film project to start planning your first scene.</p>"}
  </section>
  <footer class="wrap"><div class="directory"><p>Frame by frame.</p><a href="#projects">Back to top ↑</a></div></footer>`;
}

function crumbs(project, scene) {
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="#library">Projects</a><span aria-hidden="true">/</span>
    ${scene ? `<a href="${url(project)}">${escape(project.title)}</a><span aria-hidden="true">/</span><a href="${url(project, scene)}">${escape(scene.title)}</a>` : escape(project.title)}</nav>`;
}

function sceneIndex(project, current) {
  const labels = { breakdown: "Script", plan: "Camera plan", descriptions: "Frame descriptions", board: "Storyboard" };
  return `<div class="scene-index"><div class="index-head"><h2>Scenes</h2>${button("+ New scene", "new-scene")}</div>
    ${project.scenes.length ? project.scenes.map((scene, index) => `<a class="scene-link" href="${url(project, scene)}"${scene === current ? ' aria-current="page"' : ""}>
      <span class="scene-number">${number(index + 1)}</span><span><strong>${escape(scene.title)}</strong><small>${escape(scene.location)} · ${escape(scene.timeOfDay)}</small></span>
      <span class="scene-state">${labels[resume(scene)]} ${arrow}</span>
    </a>`).join("") : '<p class="empty-note">Add a scene to begin your storyboard.</p>'}</div>`;
}

function projectPage(project) {
  return `<div class="wrap workspace">${crumbs(project)}
    <section class="project-banner">
      <div class="project-intro"><span class="tag">${escape(project.genre)}</span>
        <h1>${escape(project.title)}</h1><p>${escape(project.synopsis)}</p>
        ${button("Edit project", "edit-project", "on-stage")}
      </div><div class="banner-cover">${cover(project)}</div>
    </section>
    ${sceneIndex(project)}
  </div>`;
}

function fieldsMarkup(fields, record) {
  return fields.map(([key, title, kind, optional]) => {
    const value = escape(record[key]);
    const reference = id() + "-error";
    const attributes = `name="${key}" aria-describedby="${reference}"${optional ? "" : " required"}`;
    const control = Array.isArray(kind)
      ? `<select ${attributes}>${kind.map(option =>
        `<option${option === record[key] ? " selected" : ""}>${option}</option>`).join("")}</select>`
      : kind === "textarea"
        ? `<textarea ${attributes} rows="${key === "dialogue" ? 3 : 4}">${value}</textarea>`
        : `<input ${attributes} value="${value}">`;
    return `<label class="field"><span>${title}</span>${control}<small class="field-error" id="${reference}"></small></label>`;
  }).join("");
}

function sceneEditor(project, scene) {
  return `<div class="wrap workspace">${crumbs(project, scene)}
    <div class="page-heading"><div><p class="kicker">Scene ${number(project.scenes.indexOf(scene) + 1)}</p>
      <h1>${escape(scene.title)}</h1></div>${link("Open storyboard " + arrow, url(project, scene, resume(scene)), "primary")}</div>
    <div class="editor-layout">
      <form id="scene-form" class="panel paper" novalidate>
        <div class="index-head"><h2>Scene details</h2></div>
        <div class="scene-fields">${fieldsMarkup(sceneFields, scene)}</div>
        <div class="form-actions"><button class="button primary" type="submit">Save scene</button>${button("Delete scene", "delete-scene", "quiet danger")}</div>
      </form>
      <aside>${sceneIndex(project, scene)}</aside>
    </div>
  </div>`;
}

function stepper(project, scene, view) {
  const steps = [["breakdown", "Breakdown"], ["plan", "Camera plan"], ["descriptions", "Frame descriptions"], ["board", "Storyboard"]];
  return `<nav class="steps" aria-label="Storyboard steps">${steps.map(([key, label], index) => {
    const enabled = index === 0 || (index === 1 ? scene.shots.length : index === 2 ? scene.context : scene.shots.some(shot => shot.frame));
    const inner = `<span>${number(index + 1)}</span>${label}`;
    return key === view
      ? `<span class="step current" aria-current="step">${inner}</span>`
      : enabled ? `<a class="step" href="${url(project, scene, key)}">${inner}</a>`
        : `<span class="step future">${inner}</span>`;
  }).join("")}</nav>`;
}

function specs(shot) {
  return `<dl class="specs">${[["Size", shot.size], ["Angle", shot.angle], ["Movement", shot.movement]]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${escape(value)}</dd></div>`).join("")}</dl>`;
}

function shotReview(scene, descriptions) {
  return `<div class="shot-list">${scene.shots.map((shot, index) => `<article class="shot-row">
      <div class="shot-number"><span>Shot</span><strong>${number(index + 1)}</strong></div>
      <div class="shot-text"><h2>${escape(shot.description)}</h2>${specs(shot)}
        ${descriptions ? `<p class="frame-text">${escape(shot.frame) || "Frame description pending."}</p>` : ""}</div>
      ${button(descriptions ? "Edit description" : "Edit shot", (descriptions ? "edit-description:" : "edit-shot:") + shot.id)}
    </article>`).join("")}</div>`;
}

function storyboard(project, scene) {
  if (!scene.shots.length) return "";
  const index = Math.max(0, scene.shots.findIndex(shot => shot.id === selection));
  const shot = scene.shots[index];
  const illustrated = scene.shots.filter(item => item.image).length;
  return `<div class="board-layout">
    <div class="screening">
      <div class="screen-top"><span>Shot ${number(index + 1)} / ${number(scene.shots.length)}</span><span>${illustrated} of ${scene.shots.length} illustrated</span></div>
      <div class="screen-image">${shot.image ? imageOf(shot) : `<div class="frame-placeholder">
        <span class="mark" aria-hidden="true"></span><p>${shot.failed ? "This illustration didn’t generate." : "Illustration pending"}</p></div>`}</div>
      <div class="filmbox" aria-label="Select a storyboard shot">${scene.shots.map((item, i) =>
        `<button data-action="select:${item.id}" aria-pressed="${item === shot}" aria-label="Shot ${number(i + 1)}${item.failed ? ", image failed" : ""}">
          <span class="thumbnail">${item.image ? imageOf(item) : '<span class="mini-frame" aria-hidden="true"></span>'}</span>
          <span>${number(i + 1)} ${item.failed ? '<i aria-hidden="true"></i>' : ""}</span>
        </button>`).join("")}</div>
    </div>
    <aside class="panel shot-detail">
      <p class="kicker">Shot ${number(index + 1)}</p><h2>${escape(shot.description)}</h2>${specs(shot)}
      <div class="detail-text"><h3>Frame description</h3><p>${escape(shot.frame) || "Generate and review a description first."}</p></div>
      ${shot.failed ? '<p class="error-state">Image generation failed. Retry with the saved description.</p>' : ""}
      <div class="detail-actions">
        ${shot.frame ? button(shot.failed ? "Retry illustration" : shot.image ? "Regenerate illustration" : "Generate illustration", "illustrate:" + shot.id, "primary") : ""}
        ${button("Edit description", "edit-description:" + shot.id)}
        ${button("Edit shot", "edit-shot:" + shot.id)}
        ${shot.image ? button("Download frame", "download:" + shot.id, "quiet") : ""}
      </div>
    </aside>
  </div>
  <details class="context"><summary>Shared visual context</summary><p>${escape(scene.context)}</p></details>`;
}

function workspace(project, scene, requested) {
  const view = ["breakdown", "plan", "descriptions", "board"].includes(requested) ? requested : resume(scene);
  const heading = { breakdown: "Shot breakdown", plan: "Camera plan", descriptions: "Frame descriptions", board: "Storyboard" };
  let intro = "";
  let content = "";
  let action = "";
  if (view === "breakdown") {
    intro = "Turn the saved scene into a sequence of camera shots.";
    action = scene.shots.length ? link("Open camera plan " + arrow, url(project, scene, "plan"), "primary") : button("Generate shot breakdown", "breakdown", "primary");
    content = `<div class="panel script-panel"><p class="kicker">${escape(scene.location)} · ${escape(scene.timeOfDay)}</p>
      <h2>${escape(scene.title)}</h2><p>${escape(scene.description)}</p>
      ${scene.dialogue ? `<blockquote>${escape(scene.dialogue)}</blockquote>` : ""}
      ${link("Edit scene", url(project, scene))}</div>`;
  } else if (!scene.shots.length || (view === "descriptions" && !scene.context) || (view === "board" && !scene.shots.some(shot => shot.frame))) {
    content = `<div class="panel script-panel"><h2>Continue from your saved work</h2>${link("Resume storyboard " + arrow, url(project, scene, resume(scene)), "primary")}</div>`;
  } else if (view === "plan") {
    intro = "Review the action, framing and camera movement before describing each frame.";
    action = scene.context ? link("Open frame descriptions " + arrow, url(project, scene, "descriptions"), "primary") : button("Generate visual context", "context", "primary");
    content = shotReview(scene, false);
  } else if (view === "descriptions") {
    intro = "Review what each image will show before requesting illustrations.";
    action = scene.shots.some(shot => !shot.frame)
      ? button("Generate frame descriptions", "describe", "primary")
      : scene.shots.some(shot => !shot.image && !shot.failed)
        ? button("Generate illustrations", "illustrate-all", "primary")
        : link("Open storyboard " + arrow, url(project, scene, "board"), "primary");
    content = `<details class="context" open><summary>Shared visual context</summary><p>${escape(scene.context)}</p></details>${shotReview(scene, true)}`;
  } else {
    intro = "Review your illustrations in shot order.";
    action = button("Export report ↓", "export", "primary");
    content = storyboard(project, scene);
  }
  return `<div class="wrap workspace">${crumbs(project, scene)}${stepper(project, scene, view)}
    <div class="page-heading"><div><h1>${heading[view]}</h1><p>${intro}</p></div>${action}</div>
    ${pending ? `<p class="busy" role="status">${pending}</p>` : ""}${content}
  </div>`;
}

function render(focus = false) {
  const { project, scene, view, missing } = route();
  const onProjects = !project && !missing;
  document.body.classList.toggle("on-projects", onProjects);
  main.innerHTML = missing ? `<div class="wrap workspace"><div class="panel script-panel"><h1>Project or scene unavailable</h1>
    <p>Open an available project from your library.</p>${link("View projects", "#library", "primary")}</div></div>`
    : !project ? library() : !scene ? projectPage(project) : !view ? sceneEditor(project, scene) : workspace(project, scene, view);
  document.title = `FrameByFrame — ${scene?.title || project?.title || "Projects"}`;
  drawArtwork();
  document.querySelector(".nav-new").disabled = Boolean(pending);
  if (focus) {
    if (location.hash === "#library") {
      const libraryTitle = document.querySelector("#library-title");
      libraryTitle.setAttribute("tabindex", "-1");
      libraryTitle.focus({ preventScroll: true });
      document.querySelector("#library").scrollIntoView();
    } else {
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }
}

function formValues(form) {
  let firstInvalid;
  const values = {};
  for (const field of form.querySelectorAll("input, textarea, select")) {
    const value = field.value.trim();
    const invalid = field.required && !value;
    field.closest("label").querySelector(".field-error").textContent = invalid ? "Enter a value to continue." : "";
    field.setAttribute("aria-invalid", String(invalid));
    if (invalid && !firstInvalid) firstInvalid = field;
    values[field.name] = value;
  }
  firstInvalid?.focus();
  return firstInvalid ? null : values;
}

function showDialog(title, contents, onSubmit) {
  focusOrigin = document.activeElement;
  submitDialog = onSubmit;
  modal.innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${title}</h2>
    <button type="button" data-action="close" class="icon-button" aria-label="Close">×</button></div>${contents}`;
  modal.showModal();
}

function edit(title, fields, record, save, remove = "") {
  showDialog(title, `<form id="dialog-form" novalidate>
    ${fieldsMarkup(fields, record)}<div class="form-actions"><button type="submit" class="button primary">Save</button>
      ${remove ? button("Delete", remove, "quiet danger") : button("Cancel", "close")}</div>
    </form>`, form => {
    const values = formValues(form);
    if (!values) return;
    modal.close();
    save(values);
  });
}

function confirmDelete(noun, copy, remove) {
  if (modal.open) modal.close();
  showDialog(`Delete ${noun}?`, `<form id="dialog-form"><p>${copy}</p><div class="form-actions">
    ${button("Cancel", "close")}<button type="submit" class="button destructive">Delete ${noun}</button></div></form>`, () => {
    modal.close();
    remove();
  });
}

function run(message, complete) {
  if (pending) return;
  pending = message;
  render();
  setTimeout(() => {
    pending = "";
    complete();
    render();
  }, 380);
}

function useNextView(project, scene, previousHash, view) {
  if (location.hash === previousHash) location.hash = url(project, scene, view);
}

function breakdown(scene) {
  const sentences = scene.description.match(/[^.!?]+[.!?]*/g)?.map(sentence => sentence.trim()).filter(Boolean) || [];
  const chunks = sentences.length >= 3 ? sentences.slice(0, 5)
    : [`Establish the location at ${scene.location}.`, scene.description, "Hold on the reaction or final action."];
  scene.shots = chunks.map((description, index) => {
    const [, size, angle, movement] = sampleShots[index % sampleShots.length];
    return { id: id(), description, size, angle, movement, frame: "", art: String(index % sampleShots.length), image: false, failed: false, revision: 0 };
  });
}

function generateDescription(scene, shot) {
  return `${shot.description} Use a ${shot.size.toLowerCase()} frame, ${shot.angle.toLowerCase()} and ${shot.movement.toLowerCase()} camera treatment. ${scene.context}`;
}

function setIllustration(shot) {
  shot.revision += Number(shot.image);
  shot.image = true;
  shot.failed = false;
}

function download(payload, filename) {
  const ref = URL.createObjectURL(payload);
  const anchor = document.createElement("a");
  anchor.href = ref;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(ref), 4000);
}

function reportName(project, scene) {
  return `${project.title}-${scene.title}`.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "storyboard";
}

function frameName(project, scene, index) {
  return `${reportName(project, scene)}-shot-${number(index + 1)}.png`;
}

function exportReport(project, scene) {
  const rows = scene.shots.map((shot, index) =>
    `Shot ${number(index + 1)}\nAction: ${shot.description}\nSize: ${shot.size}\nAngle: ${shot.angle}\nMovement: ${shot.movement}\nFrame description: ${shot.frame || "Pending"}\nImage: ${shot.image ? frameName(project, scene, index) : "Pending"}`);
  const report = [`FrameByFrame storyboard preview\n${project.title} / ${project.genre}\n${project.synopsis}`,
    `Scene: ${scene.title}\nLocation: ${scene.location}\nTime of day: ${scene.timeOfDay}\n${scene.description}`,
    scene.dialogue ? `Dialogue: ${scene.dialogue}` : "", `Shared visual context: ${scene.context}`, ...rows].filter(Boolean).join("\n\n");
  const filename = reportName(project, scene) + ".txt";
  download(new Blob([report], { type: "text/plain;charset=utf-8" }), filename);
  notice(`Downloading ${filename}`);
}

function guide() {
  const train = projects.find(project => project.id === "last-train");
  const platform = train?.scenes.find(scene => scene.id === "platform");
  const carriage = train?.scenes.find(scene => scene.id === "carriage");
  showDialog("Preview states", `<p>This local prototype uses sample illustrations and simulated generation. Edits are saved in your browser.</p>
    <div class="guide-links">
      ${link("Project library", "#library")}
      ${carriage ? link("Scene editor", url(train, carriage)) + link("Shot breakdown", url(train, carriage, "breakdown")) : ""}
      ${platform?.shots.length ? link("Camera plan", url(train, platform, "plan")) : ""}
      ${platform?.context ? link("Frame descriptions", url(train, platform, "descriptions")) : ""}
      ${platform?.shots.some(shot => shot.frame) ? link("Storyboard", url(train, platform, "board")) : ""}
      ${platform?.shots.some(shot => shot.failed) ? button("Failed illustration", "preview-failure") : ""}
    </div>`);
}

function dispatch(command) {
  const [name, key] = command.split(":");
  const { project, scene } = route();
  const shot = scene?.shots.find(item => item.id === key);
  const previousHash = location.hash;
  switch (name) {
    case "close": modal.close(); break;
    case "guide": guide(); break;
    case "preview-failure": {
      const train = projects.find(entry => entry.id === "last-train");
      const platform = train?.scenes.find(item => item.id === "platform");
      const failed = platform?.shots.find(item => item.failed);
      if (!failed) break;
      selection = failed.id;
      modal.close();
      location.hash = url(train, platform, "board");
      render();
      break;
    }
    case "new-project":
      edit("New project", projectFields, {}, values => {
        const created = { ...values, id: id(), scenes: [] };
        projects.push(created);
        persist("Project created.");
        location.hash = url(created);
      });
      break;
    case "edit-project":
      edit("Edit project", projectFields, project, values => {
        Object.assign(project, values);
        persist("Project saved.");
        render();
      }, "delete-project");
      break;
    case "delete-project":
      confirmDelete("project", "This removes the project and all of its scenes from the preview.", () => {
        projects = projects.filter(item => item !== project);
        persist("Project deleted.");
        location.hash = "#library";
      });
      break;
    case "new-scene":
      edit("New scene", sceneFields, {}, values => {
        const created = { ...values, id: id(), shots: [], context: "" };
        project.scenes.push(created);
        persist("Scene created.");
        location.hash = url(project, created);
      });
      break;
    case "delete-scene":
      confirmDelete("scene", "This removes the scene and its storyboard from the preview.", () => {
        project.scenes = project.scenes.filter(item => item !== scene);
        persist("Scene deleted.");
        location.hash = url(project);
      });
      break;
    case "breakdown":
      run("Generating shot breakdown…", () => {
        breakdown(scene);
        persist("Shot breakdown ready.");
        useNextView(project, scene, previousHash, "plan");
      });
      break;
    case "context":
      run("Generating shared visual context…", () => {
        scene.context = `Set the sequence at ${scene.location}, ${scene.timeOfDay.toLowerCase()}. Keep clothing and props consistent with the scene. Use a cool palette with warm practical light and flat, graphic shadows.`;
        persist("Shared visual context saved.");
        useNextView(project, scene, previousHash, "descriptions");
      });
      break;
    case "describe":
      run("Generating frame descriptions…", () => {
        for (const item of scene.shots.filter(item => !item.frame)) item.frame = generateDescription(scene, item);
        persist("Frame descriptions ready for review.");
      });
      break;
    case "edit-shot":
    case "edit-description": {
      const editingDescription = name === "edit-description";
      const index = number(scene.shots.indexOf(shot) + 1);
      edit(`${editingDescription ? "Edit frame description" : "Edit shot"} · ${index}`,
        editingDescription ? [["frame", "Frame description", "textarea"]] : shotFields, shot, values => {
          Object.assign(shot, values);
          persist(editingDescription ? "Frame description saved." : "Shot saved.");
          render();
        }, editingDescription ? "" : `delete-shot:${key}`);
      break;
    }
    case "delete-shot":
      confirmDelete("shot", "The remaining shots keep their descriptions and illustrations.", () => {
        scene.shots = scene.shots.filter(item => item !== shot);
        persist("Shot deleted.");
        if (!scene.shots.length) location.hash = url(project, scene, "breakdown");
        render();
      });
      break;
    case "illustrate-all":
      run("Generating illustrations…", () => {
        for (const item of scene.shots.filter(item => item.frame && !item.image && !item.failed)) setIllustration(item);
        selection = scene.shots[0]?.id ?? "";
        persist("Illustrations ready.");
        useNextView(project, scene, previousHash, "board");
      });
      break;
    case "illustrate":
      run(`Generating illustration for shot ${number(scene.shots.indexOf(shot) + 1)}…`, () => {
        setIllustration(shot);
        persist("Illustration saved.");
      });
      break;
    case "select":
      selection = key;
      render();
      main.querySelector(`[data-action="${command}"]`)?.focus({ preventScroll: true });
      break;
    case "download": {
      const canvas = main.querySelector(".screen-image canvas");
      canvas?.toBlob(blob => {
        if (blob) download(blob, frameName(project, scene, scene.shots.indexOf(shot)));
      });
      break;
    }
    case "export": exportReport(project, scene); break;
  }
}

document.addEventListener("click", event => {
  const action = event.target.closest("[data-action]");
  if (action) dispatch(action.dataset.action);
  const navigation = event.target.closest("a[href^='#']");
  if (navigation?.hash === "#main") {
    event.preventDefault();
    main.focus();
    return;
  }
  if (navigation && modal.contains(navigation)) modal.close();
  if (navigation && navigation.hash === location.hash && navigation.hash !== "#main") {
    event.preventDefault();
    render(true);
  }
});

document.addEventListener("submit", event => {
  event.preventDefault();
  if (event.target.id === "dialog-form") submitDialog?.(event.target);
  if (event.target.id === "scene-form") {
    const values = formValues(event.target);
    if (!values) return;
    Object.assign(route().scene, values);
    persist("Scene saved.");
    render();
  }
});

modal.addEventListener("close", () => {
  if (!modal.open) focusOrigin?.focus({ preventScroll: true });
});
window.addEventListener("hashchange", () => {
  if (location.hash !== "#main") render(true);
});
render(location.hash === "#library");
