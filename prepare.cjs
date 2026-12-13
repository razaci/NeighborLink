const data={}
for(const z of Object.values(require('zipcodes').codes))if(z.country==='US')data[z.zip]=[z.latitude,z.longitude,z.city+', '+z.state]
require('fs').writeFileSync('public/zips.json',JSON.stringify(data))

