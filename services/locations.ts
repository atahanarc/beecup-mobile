type Point = { latitude:number; longitude:number };
type RawLocation = {id:string} & Record<string,unknown>;
const parse = (v:unknown) => typeof v === 'number' ? v :
  typeof v === 'string' && v.trim() ? Number(v.trim().replace(',','.')) : NaN;

export function sortLocations(rows:RawLocation[], user:Point | null) {
  const rad = Math.PI/180;
  return rows.map(row=>{
    const latitude = parse(row.latitude ?? row.lat);
    const longitude = parse(row.longitude ?? row.lng ?? row.long);
    const valid = Math.abs(latitude)<=90 && Math.abs(longitude)<=180;
    const name = String(row.name || 'BeeCup');
    const address = String(row.address || row.description || row.district || '');
    let distanceVal = Infinity;
    if (valid && user) {
      const a = Math.sin((latitude-user.latitude)*rad/2)**2 + Math.cos(user.latitude*rad) *
        Math.cos(latitude*rad)*Math.sin((longitude-user.longitude)*rad/2)**2;
      distanceVal = 12742 * Math.asin(Math.sqrt(Math.min(1,Math.max(0,a))));
    }
    const dest = valid ? latitude+','+longitude : [name,address,row.city].filter(Boolean).join(', ');
    return { ...row, name, address, latitude, longitude, valid, distanceVal, status:row.status,
      distance: !Number.isFinite(distanceVal) ? '' :
        distanceVal<1 ? Math.round(distanceVal*1000)+' m' : distanceVal.toFixed(1).replace('.',',')+' km',
      url:'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(dest) };
  }).sort((a,b)=>a.distanceVal-b.distanceVal);
}

type Venue = ReturnType<typeof sortLocations>[number];
export function nearby(rows:RawLocation[], user:Point|null) {
  const sorted=sortLocations(rows,user);
  const rank=(v:Venue)=>!v.valid ? 2 : v.status==='active' ? 0 : 1;
  return sorted.sort((a,b)=>rank(a)-rank(b));
}

// Keep actual coordinates. Even identical pins can be opened via the group list.
export function pinGroups(rows:Venue[], span:Point, width:number, height:number) {
  const groups:{pin:Venue; members:Venue[]}[]=[];
  for(const pin of rows) {
    if(!pin.valid) continue;
    const group=groups.find(g=>
      Math.abs(pin.latitude-g.pin.latitude)*height < span.latitude*52 &&
      Math.abs(pin.longitude-g.pin.longitude)*width < span.longitude*52);
    if(group) group.members.push(pin);
    else groups.push({pin,members:[pin]});
  }
  return groups;
}

// Panning changes the center, not the grouping radius. Ignore MapKit rounding noise.
export function zoomChanged(old:Point,next:Point) {
  return next.latitude>0 && next.longitude>0 &&
    (Math.abs(next.latitude/old.latitude-1)>0.06 || Math.abs(next.longitude/old.longitude-1)>0.06);
}

// Join only distance labels back onto the assistant's public stock records.
export function withDistances<T extends {id:string}>(rows:T[],user:Point|null) {
  if(!user) return rows;
  const distances=new Map(sortLocations(rows.map(row=>({...row,id:row.id})),user).map(v=>[v.id,v]));
  return rows.map(row=>{
    const v=distances.get(row.id)!;
    return {...row,distance:v.distance,distanceVal:v.distanceVal};
  });
}
