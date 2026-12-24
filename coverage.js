import {report} from './test/pairs.js'

const {prior,current}=report()
const output=process.argv.includes('--rows')?{prior,current}:{prior:prior.summary,current:current.summary}
console.log(JSON.stringify(output,null,2))
