import 'zone.js'
import '@angular/compiler'
import {Component,HostListener,ChangeDetectorRef,inject} from '@angular/core'
import {bootstrapApplication} from '@angular/platform-browser'
import fields from './fields.json'
import {install} from './metal.js'

const examples=[[51,0,3,130,256,0,2,149,0,0.5,1,0,3],[62,1,4,150,290,0,2,108,1,2.8,2,3,7]]
const settings=[['Phosphor',['#98ffbd','#ffbd62','#91e5ff','#f2efe2']],['Screen',['#09251f','#21190e','#081c2c','#19191b']],['Brightness',[100,80,60,40]],['Lever step',['×1','×2','×5']]]
class Console {
 cd=inject(ChangeDetectorRef)
 fields=fields
 v=[...examples[0]]
 power=true
 active=-1
 menu=['Single prediction','Batch CSV','Information','Settings']
 page=0
 index=0
 draft=[0,0,0,0]
 saved=[...this.draft]
 settings=settings
 error=''
 rows=[]
 busy=false
 csv=''
 touched=new Set()
 get opts(){return settings.map((s,i)=>s[1][this.draft[i]])}
 header=fields.map(f=>f[0]).join(',')
 step(i){return i===11?1:+(fields[i][4]*[1,2,5][this.saved[3]]).toFixed(1)}
 outside(i){const [lo,hi]=fields[i][6];return this.ok(i)&&(+this.v[i]<lo||+this.v[i]>hi)}
 get warning(){return fields.filter((f,i)=>this.outside(i)).map(f=>f[0]).join(', ')}
 get valid(){return this.fields.every((f,i)=>this.ok(i))}
 ok(i){
 let [, ,a,b,s,c]=fields[i],x=this.v[i]
 return String(x).trim()!==''&&+x>=a&&+x<=b&&Math.abs(x/s-Math.round(x/s))<1e-7&&(!c||Object.hasOwn(c,+x))
 }
 kind(i){return !fields[i][5]?'lever':fields[i][3]===1?'toggle':'dial'}
 ratio(i){let [,,a,b,,c]=fields[i];return !this.ok(i)?0:c?Object.keys(c).indexOf(String(+this.v[i]))/(Object.keys(c).length-1):(this.v[i]-a)/(b-a)}
 focus(i){if(this.csv){this.rows=[];this.csv=""}this.active=i;this.page=0;this.draft=[...this.saved]}
 set(i,x){this.focus(i);this.touched.add(i);this.v[i]=x;this.rows=[];this.error='';this.csv=''}
 move(i,d){let [,,a,b,s,c]=fields[i],x=this.ok(i)?+this.v[i]:a
 if(c){let k=Object.keys(c);this.set(i,+k[(k.indexOf(String(x))+d+k.length)%k.length])}
 else this.set(i,+Math.min(b,Math.max(a,x+d*this.step(i))).toFixed(1))}
 preset(i){this.v=[...examples[i]];this.touched=new Set(fields.keys());this.active=-1;this.go(0);this.csv='';this.rows=[]}
 go(p){this.draft=[...this.saved];this.page=p;this.index=0;this.error='';this.active=-1;if(p<2){this.rows=[];this.csv=""}}
 key(k){
 if(!this.power||this.busy)return
 if(k==='Esc'){this.go(0);return}
 if(k==='↑'||k==='↓'){
 let d=k==='↑'?-1:1
 if(this.page===3)this.index=(this.index+d+4)%4
 else this.go((this.page+d+4)%4)
 }else if(this.page===3){
 if(k==='Enter'){this.saved=[...this.draft];this.go(0)}
 else this.draft[this.index]=(this.draft[this.index]+(k==='←'?-1:1)+settings[this.index][1].length)%settings[this.index][1].length
 }else if(k==='Enter'){
 if(this.page===0)this.predict()
 if(this.page===1)document.getElementById('file').click()
 }}
 keyboard(e){if(e.target.tagName==='INPUT'||e.target.tagName==='BUTTON'&&e.key==='Enter')return
 let k=({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Escape:'Esc',Enter:'Enter'})[e.key]
 if(k){e.preventDefault();this.key(k)}}
 ngAfterViewInit(){window.addEventListener('keydown',e=>this.keyboard(e));install(this)}
 async upload(e){let f=e.target.files[0];if(!f)return;e.target.value='';this.go(1)
 if(f.size>2000000){this.error='CSV exceeds 2 MB';return}
 this.csv=await f.text();if(!this.csv){this.error='Empty CSV';this.cd.detectChanges();return}await this.predict(true)}
 async predict(batch=false,pdf=false){
 if(this.busy||!this.power)return
 if(!batch&&!this.valid){this.error='Correct the red inputs';return}
 if(!pdf){let input=this.csv;this.go(batch?1:0);if(batch)this.csv=input}
 this.busy=true;this.error=''
 try{
 const res=await fetch('/predict'+(pdf?'?pdf':''),{method:'POST',headers:{'Content-Type':batch?'text/csv':'application/json'},body:batch?this.csv:JSON.stringify(Object.fromEntries(fields.map((f,i)=>[f[0],this.v[i]])))})
 if(!res.ok)throw Error((await res.json()).error)
 if(pdf){let a=document.createElement('a');a.href=URL.createObjectURL(await res.blob());a.download='Team68_predictions.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 else this.rows=(await res.json()).rows
 }catch(e){this.error=e.message||'Connection failed'}finally{this.busy=false;this.cd.detectChanges()}}
}
Component({selector:'console-app',standalone:true,template:`
<section class="intro"><div class="stamp">TEAM 68 &nbsp; / &nbsp; INTRODUCTION TO MACHINE LEARNING</div>
<h1>Cleveland Heart Disease Classifier</h1>
<p class="plate">Enter 13 clinical features to predict whether heart disease was recorded. The app uses logistic regression trained on Cleveland patient records for an educational demonstration.</p></section>
<main [class.off]="!power">
<header><div class="brand"><span class="atom">⚛</span><div><small>TEAM 68 &nbsp; / &nbsp; CLEVELAND SERIES</small><h2>Cardiac Classifier</h2></div></div>
<div class="serial">AC–68<br><small>MODEL 01</small></div>
<button class="power" aria-label="Power" [attr.aria-pressed]="power" (click)="power=!power;draft=saved.slice()"><i></i>{{power?'ON':'OFF'}}</button></header>

<fieldset [disabled]="!power||busy">
<section class="bank"><div class="bar">INPUT FEATURES <span></span><button (click)="preset(0)">Sample A</button><button (click)="preset(1)">Sample B</button></div>
<div class="rails">
@for(f of fields;track f[0];let i=$index){
<div class="rail" [class.outside]="outside(i)" [class.selected]="active===i" [title]="f[1]">
<button class="label" (click)="focus(i)"><i [class]="active===i?'orange':!ok(i)?'red':outside(i)?'yellow':touched.has(i)?'green':'yellow'"></i>{{f[0]}}</button>
<input [attr.aria-label]="f[0]" [class.bad]="!ok(i)" [value]="v[i]" (focus)="focus(i)" (input)="set(i,$any($event.target).value)" (keydown.enter)="$any($event.target).blur();active=-1">
<div class="mechanism" [class]="kind(i)" [style.--r]="ratio(i)">
@if(kind(i)==='lever'){
<input type="range" [attr.aria-label]="f[1]" [min]="f[2]" [max]="f[3]" [step]="step(i)" [value]="v[i]" (input)="set(i,+$any($event.target).value)" (keydown.arrowup)="$event.preventDefault();move(i,1)" (keydown.arrowdown)="$event.preventDefault();move(i,-1)">
}@else{<button [attr.aria-label]="f[1]" (click)="move(i,1)" (contextmenu)="$event.preventDefault();move(i,-1)"><em></em></button>}
</div>
<small>{{ok(i)?(f[5]?f[5][+v[i]]:f[2]+' – '+f[3]):'INVALID'}}</small>
</div>}
</div></section>
<section class="lower">
<div class="bezel"><div class="crt" [style.color]="opts[0]" [style.background]="opts[1]" [style.filter]="'brightness('+opts[2]+'%)'">
@if(power){
<div class="status">● {{menu[page]}} <span>AC / 68</span></div>
@if(error){<strong>{{error}}</strong>}
@else if(page===3){@for(s of settings;track s[0];let j=$index){<div class="setting" [class.chosen]="index===j" (click)="index=j">{{s[0]}} <b>‹ {{opts[j]}} ›</b></div>}}
@else if(page===2){<b>Team 68 · Cleveland</b><br>Logistic Regression<br>CV F1 0.821 ± 0.015<br>Test accuracy 85.2% · n=61<br>Miras / Aslan / Samal / Zanggar}
@else if(busy){<strong>Processing…</strong>}
@else if(page===1){<strong>{{rows.length?rows.length+' records':'Load a CSV'}}</strong><div>13 columns · up to 500 rows</div>}
@else if(active>=0){<strong>{{fields[active][1]}}</strong><div>{{ok(active)?(fields[active][5]?.[+v[active]]||v[active]):'Invalid input'}} · {{fields[active][5]?'Use listed codes':'Step '+step(active)}}</div>}
@else if(rows.length){<strong>{{rows[0].prediction||'Check inputs'}}</strong><div>Class 1 score · {{(rows[0].score*100).toFixed(1)}}%</div>}
@else{<svg viewBox="0 0 400 65"><path d="M0 36H55L65 28 74 36H92L99 47 109 5 117 58 125 36H144Q156 17 169 36H254L264 28 273 36H291L298 47 308 5 316 58 324 36H343Q355 17 368 36H400"/></svg><b>Ready for prediction</b>}
@if(page===0&&warning){<div class="warn">⚠ Outside Cleveland range · {{warning}}</div>}
<footer>{{page===3?'↑ ↓ Select  ← → Adjust  Enter Save  Esc Cancel':'↑ ↓ Menu   ·   Enter Select   ·   Esc Home'}}</footer>}
</div></div>
<div class="control"><div class="bar">COAC <span></span><button (click)="go(3)">Settings</button></div>
<div class="keys">@for(k of ['←','↑','→','Esc','↓','Enter'];track k){<button (click)="key(k)">{{k}}</button>}</div>
<button class="predict" (click)="predict()">Predict &nbsp; ▶</button></div>
<div class="channels"><div class="bar">DATA CHANNELS</div>
<input hidden #file id="file" type="file" accept=".csv" (change)="upload($event)">
<button (click)="file.click()" #load>↑ &nbsp; Import CSV</button>
<button [disabled]="!rows.length" (click)="predict(!!csv,true)">↓ &nbsp; Export PDF</button>
<a href="/sample.csv" download>CSV template ↗</a><button class="info" (click)="go(2)">Info</button>
<div class="csvnote"><b>CSV COLUMN ORDER</b><code>@for (field of fields; track $index) {{{field[0]}}@if (!$last) {,<wbr>}}</code>One patient per row · Numeric codes only</div></div>
</section></fieldset>
@if(power&&rows.length&&csv){<article><table><tr><th>Row</th>@for(f of fields;track f[0]){<th>{{f[0]}}</th>}<th>Prediction</th></tr>
@for(r of rows;track $index;let i=$index){<tr><td>{{i+1}}</td>@for(v of r.values;track $index;let j=$index){<td>{{v}}@if(r.errors[fields[j][0]]){<b class="bad"> !</b>}@if(r.warnings[fields[j][0]]){<b class="flag" [title]="r.warnings[fields[j][0]]"> ⚠</b>}</td>}<td>{{r.prediction||'Invalid'}}</td></tr>}</table>
<table><tr><th>Row</th><th>Feature</th><th>Input checks</th></tr>@for(r of rows;track $index;let i=$index){@for(k of keys(r.warnings);track k){<tr><td>{{i+1}}</td><td>{{k}}</td><td>⚠ {{r.warnings[k]}}</td></tr>}@for(k of keys(r.errors);track k){<tr><td>{{i+1}}</td><td>{{k}}</td><td>{{r.errors[k]}}</td></tr>}}</table></article>}
</main>`})(Console)
Console.prototype.keys=Object.keys
bootstrapApplication(Console)
