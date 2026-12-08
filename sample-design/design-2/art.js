const frames = [
  "Mina waits below a platform clock as a coral train comes into view.",
  "Mina looks toward the train, seen in profile against the blue station wall.",
  "A yellow ticket between Mina’s fingers, seen from above.",
  "Mina steps up to the open doors of a train."
];

const palette = {
  yellow:"#ffe600", blue:"#007fff", coral:"#ef3b2c", ink:"#333333",
  white:"#ffffff", water:"#9dd9ff", night:"#213653", skin:"#ffc7a4", coat:"#f37738"
};

function painter(canvas) {
  const ctx=canvas.getContext("2d");
  ctx.lineJoin="round";
  ctx.lineCap="round";
  function draw(path,color,line=3) {
    ctx.fillStyle=color;
    if(color) ctx.fill(path);
    if(line) {
      ctx.strokeStyle=palette.ink;
      ctx.lineWidth=line;
      ctx.stroke(path);
    }
  }
  function path(data,color,line) { draw(new Path2D(data),color,line); }
  function box(x,y,w,h,color,line) {
    const outline=new Path2D();
    outline.rect(x,y,w,h);
    draw(outline,color,line);
  }
  function ellipse(x,y,rx,ry,color,line) {
    const outline=new Path2D();
    outline.ellipse(x,y,rx,ry,0,0,Math.PI*2);
    draw(outline,color,line);
  }
  function cloud(x,y,scale) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    path("M10 46C-4 29 9 16 27 19C34-4 62-7 74 16C93 2 114 12 119 30C140 29 148 51 132 59H18Z",palette.white,0);
    ctx.restore();
  }
  return {ctx,path,box,ellipse,cloud};
}

function renderLens(canvas) {
  const {ctx,path,box,ellipse,cloud}=painter(canvas);
  const {blue,white,coral,ink,water,night,yellow}=palette;
  ellipse(449,326,302,302,blue,0);
  ctx.save();
  const clip=new Path2D();
  clip.arc(449,326,267,0,Math.PI*2);
  ctx.clip(clip);
  ellipse(449,326,267,267,water,0);
  ellipse(545,244,57,57,yellow,0);
  path("M158 362Q281 266 413 360Q519 279 762 356V660H158Z","#c1eaff",0);
  path("M116 420Q276 344 415 399Q621 350 752 414V625H91Z",white,0);
  path("M120 455Q424 418 745 462V655H120Z",blue,0);
  path("M114 438L763 438V487H722V610H651V500Q605 455 555 500V610H493V500Q449 453 401 500V610H339V500Q296 453 249 500V610H184V487H114Z",ink,0);
  path("M120 434H753V467H120Z",white,0);
  path("M235 471H711",null,3);
  for(let x=177;x<750;x+=48) path("M"+x+" 487v12",null,2);
  ctx.save();
  ctx.translate(18,0);
  path("M220 352Q220 336 239 336H600Q638 336 673 367L711 403Q720 421 696 421H220Z",coral,4);
  path("M220 365H640L687 401H220Z",white,0);
  for(let x=258;x<567;x+=65) box(x,353,42,31,night,0);
  path("M585 353L620 358L663 387H585Z",night,0);
  for(let x=254;x<672;x+=86) ellipse(x,421,12,7,ink,0);
  ellipse(681,406,7,6,yellow,0);
  ctx.restore();
  cloud(237,203,.62);
  cloud(594,206,.46);
  ctx.restore();

  cloud(73,108,1.17);
  cloud(649,79,.79);
  cloud(38,465,.76);

  // The markings outside the lens are registration marks from a viewfinder.
  path("M618 30h30v27M244 22h-26v29M753 480v31h-29M170 479v32h30",null,3);
  path("M771 190v31M756 205h31M121 311v22M110 322h22",null,2);
}

function renderSketch(canvas) {
  const {ctx,path,box,ellipse,cloud}=painter(canvas);
  const {yellow,blue,coral,ink,white,water,night,skin,coat}=palette;
  const image=canvas.dataset.art;
  box(0,0,640,400,water,0);
  if(image==="roof") {
    box(0,0,640,400,blue,0);
    ellipse(480,115,54,54,yellow,0);
    cloud(43,48,.78);
    cloud(418,153,.9);
    path("M0 295L123 236L285 290L386 228L536 280L640 239V400H0Z",night,0);
    path("M0 355L190 302L302 350L472 284L640 313V400H0Z",coral,0);
    path("M224 317L291 304L359 317V370H224Z",white);
    path("M260 313V215L273 205",null,4);
    ellipse(273,205,5,5,ink,0);
    path("M292 246Q322 219 299 187M315 263Q353 220 324 170",null,4);
    box(290,327,50,26,ink,0);
    ellipse(249,340,8,8,yellow);
    return;
  }
  if(image==="0") {
    box(0,0,640,400,blue,0);
    path("M0 0H640L240 147L0 128Z",night,0);
    path("M0 216L236 145L640 281V400H0Z",white,0);
    path("M213 152L640 267V293L194 158Z",yellow,0);
    path("M0 264L205 165M55 376L237 178M240 395L283 194",null,2);
    path("M459 164L592 97L640 131V230L459 258Z",coral);
    path("M463 171L594 121L631 142V170L463 208Z",white,0);
    path("M484 165L535 146V182L484 193Z",night,0);
    path("M552 141L594 124L624 145V168L552 183Z",night,0);
    ellipse(475,233,6,6,yellow);
    ellipse(217,77,32,32,yellow);
    path("M217 61V79L230 86",null,3);
    path("M111 281L127 219H144L163 285L148 292L136 255L128 288Z",coat);
    ellipse(137,209,12,13,skin);
    path("M125 208Q125 189 139 198Q151 202 149 210L139 205Z",ink,0);
  } else if(image==="1") {
    box(464,0,176,400,blue,0);
    path("M0 166L464 124L640 203M0 231L464 154L640 249M0 320L464 199L640 302",null,2);
    path("M85 400C109 333 133 315 207 283L223 247L291 241L325 289C365 320 382 353 397 400Z",coat);
    path("M218 266C203 242 190 209 185 188C167 116 207 65 266 67C318 66 341 101 337 155L362 184L337 194L335 224C332 244 312 257 291 257L289 274Z",skin);
    path("M221 239Q169 215 171 152Q183 64 266 65Q327 65 341 120Q311 109 286 141Q277 192 227 213Z",night);
    path("M314 164L328 162M329 212L339 212M235 293L279 319L307 283M280 321V399",null,4);
    box(520,58,76,31,yellow);
    path("M557 66h24m-24 6h24m-24 6h15",null,2);
  } else if(image==="2") {
    box(0,0,640,400,"#c4dcec",0);
    path("M0 29L640 269M0 145L573 400M137 0L640 172",null,2);
    path("M0 319L153 246L233 297L174 400H0Z",coat);
    path("M147 253C164 226 205 173 262 183L340 202Q368 227 336 251L424 210Q449 209 449 232Q449 255 348 310L253 333L187 355Z",skin);
    path("M267 156L493 95L523 215L300 277Z",yellow);
    path("M301 153L328 269M344 172L463 139M349 188L433 163M352 207L458 176",null,3);
    path("M181 287C218 246 243 229 264 229L325 228Q350 239 332 256L282 272L251 300",skin);
  } else {
    box(0,0,640,400,night,0);
    box(34,40,572,320,coral);
    box(49,72,130,104,water);
    box(466,72,124,104,water);
    box(207,62,219,298,yellow);
    path("M207 358H427L566 400H86Z",white);
    path("M279 379L284 265L260 280L239 252L271 207L309 190L347 202L378 248L358 267L345 261L348 376L329 380L316 312L303 375Z",coat);
    ellipse(315,175,25,25,skin);
    path("M291 176C284 155 302 143 315 146C330 145 343 156 340 172L314 171Z",night);
    path("M313 228L299 357M381 74V343M235 74V343",null,3);
  }
  // Quiet print marks on the illustration, kept outside the composition.
  ctx.fillStyle=white;
  for (const [x,y] of [[17,17],[618,17],[17,378],[618,378]]) ctx.fillRect(x,y,5,5);
}

function drawArtwork() {
  document.querySelectorAll("canvas[data-art]").forEach(canvas => {
    if(canvas.dataset.art==="lens") renderLens(canvas);
    else renderSketch(canvas);
  });
}
