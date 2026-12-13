const fs=require('fs')
const run=cmd=>require('child_process').execSync('wrangler '+cmd,{encoding:'utf8',stdio:['inherit','pipe','inherit']})
let config=fs.readFileSync('wrangler.toml','utf8')
if(config.includes('REPLACE_ID')){
const result=run('d1 create neighborlink')
console.log(result)
const id=result.match(/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}/i)?.[0]
if(!id)throw Error('Set database_id in wrangler.toml using the D1 ID above and retry.')
fs.writeFileSync('wrangler.toml',config.replace('REPLACE_ID',id))
}
console.log(run('d1 execute neighborlink --remote --file=schema.sql --yes'))
console.log(run('d1 execute neighborlink --remote --file=accounts.sql --yes'))
console.log(run('deploy'))

