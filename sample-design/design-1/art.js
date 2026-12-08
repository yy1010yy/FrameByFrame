function stroke(context, shape, color, width) {
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke(shape);
}

function renderRibbon(canvas) {
  const context = canvas.getContext("2d");
  const strip = new Path2D("M 82 360 C 211 453 424 383 440 246 C 457 97 299 77 269 179 C 226 318 410 500 674 343 C 760 292 808 213 835 141");
  const over = new Path2D("M 229 404 C 344 394 427 330 440 246 C 457 97 299 77 269 179");
  context.lineCap = "round";
  context.lineJoin = "round";
  function paint(shape) {
    stroke(context, shape, "#07102c", 82);
    stroke(context, shape, "#1354d4", 78);
    stroke(context, shape, "#2978f4", 67);
    stroke(context, shape, "#4da2ff", 54);
    stroke(context, shape, "#6ab6ff", 42);
    context.setLineDash([3, 17]);
    stroke(context, shape, "#14399a", 66);
    stroke(context, shape, "#6ab6ff", 49);
    context.setLineDash([]);
    context.setLineDash([29, 9]);
    stroke(context, shape, "#2266e3", 35);
    stroke(context, shape, "#88caff", 30);
    context.setLineDash([]);
  }
  paint(strip);
  paint(over);
  context.translate(594,154);
  context.rotate(-.26);
  context.fillStyle = "#ffd731";
  context.strokeStyle = "#000";
  context.lineWidth = 4;
  context.beginPath();
  for(let n=0;n<16;n++) {
    const a = n*Math.PI/8;
    const radius = n%2 ? 43 : 60;
    context.lineTo(radius*Math.cos(a),radius*Math.sin(a));
  }
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle="#000";
  context.beginPath();
  context.moveTo(-12,-19);
  context.lineTo(23,0);
  context.lineTo(-12,19);
  context.fill();
}

const frames = [
  "An empty platform with a yellow clock and a red train emerging into the station.",
  "A profile of Mina in an orange jacket looking down the blue platform.",
  "A close view of Mina holding a yellow ticket between two fingers.",
  "Mina stands beside the illuminated doors of the last train."
];

function renderSketch(canvas) {
  const context = canvas.getContext("2d");
  const image = canvas.dataset.art;
  context.lineJoin = "round";
  context.lineCap = "round";
  const shape = (data,fill,line=4) => {
    const path = new Path2D(data);
    if(fill) {
      context.fillStyle=fill;
      context.fill(path);
    }
    if(line) stroke(context,path,"#101622",line);
  };
  const rect=(x,y,width,height,fill,line=4)=>shape("M"+x+" "+y+"h"+width+"v"+height+"h-"+width+"Z",fill,line);
  const disc=(x,y,r,fill,line=4)=>{
    const path=new Path2D();
    path.arc(x,y,r,0,2*Math.PI);
    context.fillStyle=fill;
    context.fill(path);
    stroke(context,path,"#101622",line);
  };
  const train = "#e44c2f", yellow="#ffd767", blue="#93c0ed", dark="#242e46", white="#f7eede";
  rect(0,0,640,400,blue,0);
  if(image==="roof") {
    rect(0,0,640,400,"#fa6b39",0);
    disc(468,135,67,yellow);
    shape("M0 288L106 235L212 261L307 217L399 264L533 213L640 250V400H0Z","#e9ccff");
    shape("M0 339H640V400H0Z","#55db9c");
    shape("M116 305Q200 268 279 300L337 339H98Z",dark);
    shape("M282 290C238 242 281 187 354 156L531 177L527 191L376 177C326 206 304 250 307 290Z",white);
    shape("M352 154L401 125M367 166L431 157M372 173L425 189",null);
  } else if(image==="0") {
    rect(0,0,640,400,blue,0);
    shape("M0 0H640L622 61L244 169L0 142Z",dark);
    shape("M0 401V225L239 182L640 303V400Z",white);
    shape("M240 181L640 275V304L215 187Z",yellow);
    shape("M57 209L211 191M24 262L225 198M38 324L267 214M145 400L312 223",null,2);
    shape("M585 104L635 132L640 235L446 248V174Z",train);
    shape("M479 179L558 152V198L477 213Z",dark);
    shape("M578 145L612 133L625 149L628 183L578 194Z",dark);
    disc(463,227,7,yellow);
    disc(269,92,28,yellow);
    shape("M269 76V93L280 99",null,3);
    shape("M143 246L151 202L164 200L178 251L167 255L158 226L156 253Z",train);
    disc(158,192,10,white,3);
  } else if(image==="1") {
    rect(460,0,180,400,dark,0);
    shape("M30 176L460 133L640 225M0 240L460 157L640 256M0 373L460 196L640 313",null,3);
    shape("M86 400C109 333 133 316 205 283L223 247L290 241L324 290C365 320 382 353 394 400Z",train);
    shape("M219 264C203 242 189 214 186 190C165 115 207 66 266 67C318 66 341 101 337 155L362 184L337 194L335 224C332 244 312 257 291 257L289 270Z",white);
    shape("M221 239Q170 216 171 152Q183 63 267 66Q327 65 341 120Q312 109 286 142Q276 193 227 213Z",dark);
    shape("M313 166L329 164M329 214L340 211M235 292L279 320L303 285M280 322V399",null,4);
    rect(510,47,64,29,yellow,3);
  } else if(image==="2") {
    rect(0,0,640,400,"#b2a1eb",0);
    shape("M0 0H640M0 64L640 296M0 169L573 400M108 0L640 188",null,2);
    shape("M0 317L153 246L232 296L174 400H0Z",train);
    shape("M147 253C164 226 205 173 262 183L340 202Q368 227 336 251L424 210Q449 209 449 232Q449 255 348 310L253 333L187 355Z",white);
    shape("M271 155L493 95L523 216L301 277Z",yellow);
    shape("M301 154L328 269M344 172L463 139M350 188L439 165M354 204L457 177",null,3);
    shape("M182 287C218 245 242 229 264 229L325 228Q350 239 332 256L282 272L251 300",white);
  } else {
    rect(0,0,640,400,dark,0);
    rect(34,38,571,320,train);
    rect(47,77,130,105,blue);
    rect(468,77,122,105,blue);
    rect(208,64,217,294,yellow);
    shape("M205 359H435L564 401H104Z",white);
    shape("M283 378L285 263L261 279L240 252L271 208L309 191L347 202L377 248L358 267L345 261L348 376L329 380L316 309L303 375Z",train);
    disc(315,174,25,white);
    shape("M292 176C284 156 302 142 315 146C330 145 342 155 340 171Z",dark);
    shape("M314 230L300 355M381 74V345M235 75V341",null,3);
  }
  // Small two-tone flecks give the thumbnails a printed finish at native size.
  let seed=5145;
  for(let i=0;i<4800;i++) {
    seed=(seed*16807)%2147483647;
    const x=seed%640;
    seed=(seed*16807)%2147483647;
    const y=seed%400;
    context.fillStyle=i%2 ? "#10162216" : "#ffffff35";
    context.fillRect(x,y,2,1);
  }
}

function drawArtwork() {
  document.querySelectorAll("canvas[data-art]").forEach(canvas => {
    if(canvas.dataset.art==="ribbon") renderRibbon(canvas);
    else renderSketch(canvas);
  });
}
