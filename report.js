/* Portable, local-only PDF report; images preserve Cyrillic and Arabic shaping. */
'use strict';
const AyaReport=(()=>{
  const enc=new TextEncoder();
  const ascii=s=>enc.encode(s);
  function base64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
  function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
  const obj=x=>x&&typeof x==='object'?x:{};
  function prepare(data, sections, vocab, quizzes, writing, listening){
    const ans=Object.entries(obj(data.answers)).filter(([i,a])=>quizzes[i]&&a&&typeof a.correct==='boolean');
    const errors=ans.filter(([,a])=>!a.correct); const know=Object.entries(obj(data.known)).filter(([i,v])=>v===true&&vocab[i]);
    const rows=[];const add=(label,value,type='normal')=>rows.push({label,value:String(value??''),type});
    add('Имя ученика',data.studentName||'Не указано');add('Дата',new Date(data.created).toLocaleString('ru-RU',{dateStyle:'long',timeStyle:'short'}));
    add('Пройдено разделов',sections.filter(([k])=>data.done[k]).length+' из '+sections.length);add('Изучено слов',know.length+' из '+vocab.length);add('Проверено упражнений',ans.length+' из '+quizzes.length);add('Верных ответов',ans.filter(([,v])=>v.correct).length+' из '+ans.length);
    rows.push({type:'heading',label:'Прогресс по разделам'});sections.forEach(([k,label])=>add(label,data.done[k]?'Пройдено':'Не отмечено'));
    rows.push({type:'heading',label:'Результаты по группам'});const groups=Object.entries(obj(data.scores));if(groups.length)groups.forEach(([k,v])=>add(k,(v.score??0)+' из '+(v.total??0)));else add('','Ещё нет завершённых групп.');
    rows.push({type:'heading',label:'Ответы, требующие внимания'});if(errors.length){errors.forEach(([i,a])=>{add((+i+1)+'. '+quizzes[i].prompt,'','subhead');add('Ответ ученика',a.answer||'Без ответа');const q=quizzes[i];add('Ожидаемый ответ',q.kind==='choice'?q.options[q.answer]:q.kind==='type'?q.answer[0]:q.answer.join(' '))})}else add('',ans.length?'В проверенных ответах нет ошибок.':'Упражнения ещё не проверены.');
    rows.push({type:'heading',label:'Письменные задания'});writing.forEach((w,i)=>add(w.title,obj(data.writing)[i]||'Не выполнено','response'));
    rows.push({type:'heading',label:'Аудирование'});listening.forEach(w=>add(w.title,obj(data.listening)[w.id]||'Нет ответа','response'));
    return rows;
  }
  function render(rows){
    const pages=[],width=794,height=1123,pad=54,scale=1.5;let canvas,ctx,y,pageNumber=0;
    const font=(size,bold=false)=>`${bold?'bold ':''}${size}px Arial, "Noto Sans Arabic", Tahoma, sans-serif`;
    function newPage(){canvas=document.createElement('canvas');canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);ctx=canvas.getContext('2d');ctx.scale(scale,scale);ctx.fillStyle='#fffdf9';ctx.fillRect(0,0,width,height);ctx.fillStyle='#536540';ctx.fillRect(0,0,width,12);ctx.textAlign='left';ctx.direction='ltr';ctx.font=font(15,true);ctx.fillText('ARABIC WITH AYA',pad,43);ctx.font=font(24,true);ctx.fillStyle='#28362c';ctx.fillText(pageNumber?'Отчёт ученика · продолжение':'Отчёт ученика',pad,79);ctx.font=font(14);ctx.fillStyle='#687169';ctx.fillText('A1 · Юнит 5 — Еда и напитки',pad,102);ctx.strokeStyle='#e4ddce';ctx.beginPath();ctx.moveTo(pad,120);ctx.lineTo(width-pad,120);ctx.stroke();pageNumber++;ctx.font=font(11);ctx.fillStyle='#687169';ctx.fillText('Arabic with Aya  •  Страница '+pageNumber,pad,height-23);y=145;pages.push(canvas)}
    function wrap(text,maxWidth){let lines=[];String(text).split(/\r?\n/).forEach(par=>{if(!par){lines.push('');return}let line='';for(const word of par.split(/\s+/)){let test=line?line+' '+word:word;if(ctx.measureText(test).width<=maxWidth){line=test;continue}if(line){lines.push(line);line=''}if(ctx.measureText(word).width<=maxWidth){line=word;continue}let part='';for(const ch of Array.from(word)){if(part&&ctx.measureText(part+ch).width>maxWidth){lines.push(part);part=''}part+=ch}line=part}lines.push(line)});return lines}
    function pageSpace(needed){if(y+needed>height-55)newPage()}
    function text(t,{size=16,bold=false,color='#28362c',leading=size*1.55,indent=0,after=5,rtl=false}={}){ctx.font=font(size,bold);const lines=wrap(t,width-2*pad-indent);for(const line of lines){pageSpace(leading);ctx.font=font(size,bold);ctx.fillStyle=color;ctx.direction=rtl?'rtl':'ltr';ctx.textAlign=rtl?'right':'left';ctx.fillText(line,rtl?width-pad:pad+indent,y+size);y+=leading}y+=after}
    const arabicDominant=t=>{const s=String(t);return (s.match(/[\u0600-\u06ff]/g)||[]).length>(s.match(/[A-Za-zА-Яа-яЁё]/g)||[]).length};
    newPage();for(const r of rows){if(r.type==='heading'){pageSpace(68);y+=12;ctx.fillStyle='#f0eadc';ctx.fillRect(pad-5,y,width-2*pad+10,30);text(r.label,{size:18,bold:true,color:'#536540',leading:29,after:10});continue}if(r.type==='subhead'){pageSpace(76);text(r.label,{size:16,bold:true,leading:25,after:4});continue}if(r.type==='response'){pageSpace(70);text(r.label,{size:16,bold:true,after:1});text(r.value,{size:17,rtl:arabicDominant(r.value),after:10});continue}if(r.label){pageSpace(52);text(r.label,{size:14,bold:true,color:'#687169',leading:20,after:0})}text(r.value,{size:17,rtl:arabicDominant(r.value),after:8})}
    return pages;
  }
  function pdf(pages,data){
    const chunks=[],offsets=[0];let size=0;const push=b=>{if(typeof b==='string')b=ascii(b);chunks.push(b);size+=b.length};const obj=(i,body)=>{offsets[i]=size;push(`${i} 0 obj\n`);push(body);push('\nendobj\n')};
    push('%PDF-1.4\n%');push(new Uint8Array([0xe2,0xe3,0xcf,0xd3]));push('\n%AYAREPORT:'+base64(enc.encode(JSON.stringify(data)))+'\n');
    const ids=pages.map((_,i)=>3+i*3);obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,`<< /Type /Pages /Count ${pages.length} /Kids [${ids.map(i=>i+' 0 R').join(' ')}] >>`);
    pages.forEach((c,j)=>{const id=ids[j],im=id+1,stream=id+2;const raw=atob(c.toDataURL('image/jpeg',.88).split(',')[1]);const bytes=Uint8Array.from(raw,x=>x.charCodeAt(0));obj(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im${j} ${im} 0 R >> >> /Contents ${stream} 0 R >>`);offsets[im]=size;push(`${im} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);push(bytes);push('\nendstream\nendobj\n');const p=`q\n595.28 0 0 841.89 0 0 cm\n/Im${j} Do\nQ`;obj(stream,`<< /Length ${ascii(p).length} >>\nstream\n${p}\nendstream`)});
    const pos=size;push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${pos}\n%%EOF\n`);return new Blob(chunks,{type:'application/pdf'});
  }
  return {prepare,render,pdf,download};
})();
