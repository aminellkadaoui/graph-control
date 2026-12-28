(function(){
  $.evalFile(new File(HOSTPATH));
  if (app.project.file || app.project.numItems > 0) return 'REFUSED: the open project is not empty';
  var c = app.project.items.addComp('GC Test', 1920, 1080, 1, 4, 30), s = c.layers.addShape(), out = [], T = s.property('ADBE Transform Group');
  var sc = T.property('ADBE Scale'), po = T.property('ADBE Position'), op = T.property('ADBE Opacity');
  sc.setValueAtTime(1, [100,100]); sc.setValueAtTime(2, [200,200]);
  po.setValueAtTime(1, [480,540]); po.setValueAtTime(2, [1440,540]);
  op.setValueAtTime(0, 0); op.setValueAtTime(1, 100); op.setValueAtTime(2, 0); op.setValueAtTime(3, 50);
  c.openInViewer(); s.selected = true;
  function row(p, d, a, b){ var r = []; for (var i = 0; i <= 10; i++) { var v = p.valueAtTime(a + (b - a) * i / 10, true); r.push((d === null ? v : v[d]).toFixed(3)); } return r.join(' '); }
  out.push('BEFORE keys S/P/O ' + [sc.numKeys, po.numKeys, op.numKeys].join('/')); out.push('Scale ' + row(sc, 0, 1, 2));
  out.push('read ' + GCX.read()); out.push('apply 75/75 ' + GCX._apply(75, 75, null));
  out.push('AFTER keys S/P/O ' + [sc.numKeys, po.numKeys, op.numKeys].join('/')); out.push('Scale ' + row(sc, 0, 1, 2)); out.push('Pos.x ' + row(po, 0, 1, 2));
  for (var k = 1; k <= 4; k++) { op.setInterpolationTypeAtKey(k, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.LINEAR); op.setSelectedAtKey(k, k === 2 || k === 3); }
  out.push('middle segment only ' + GCX._apply(100, 35.5, null)); out.push('Opacity 0-1 ' + row(op, null, 0, 1)); out.push('Opacity 1-2 ' + row(op, null, 1, 2)); out.push('Opacity 2-3 ' + row(op, null, 2, 3)); out.push('Opacity keys ' + op.numKeys);
  return out.join('\n');
})()
