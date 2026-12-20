import {db,all,one,act,tx,demo} from './domain.ts'
if(!demo)throw Error('This repair applies to the sample catalog only')
const admin=one("select id,role from users where role='admin' and active=1")
if(!admin)throw Error('Administrator missing')
const result=tx(()=>{
const changed=[]
for(const name of ['Mustard Oil','Soy Sauce']){
const p=one("select * from products where name=? and sku like 'SB%' order by id limit 1",name)
if(!p)throw Error('Missing sample product '+name)
if(p.unit==='ml')continue
if(p.unit!=='g'||p.size!==500||p.reserved)throw Error('Review modified or reserved product '+name)
act(admin,'product',{...p,unit:'ml'})
changed.push(name)
}
if(!one("select id from products where name='Bread' and unit='g'")){
act(admin,'product',{name:'Bread',brand:'Local',category:'Snacks & drinks',sku:'SB1103',barcode:'894100000102',unit:'g',size:400,price:70,cost:48,discount:0,tax:0,stock:100,minimum:10,aisle:'7',shelf:'B1',supplier:1,active:1,description:'Demo sliced bread, 400 g',expiry:'',image:''})
changed.push('Bread')
}
runAudit(changed)
return changed
})
function runAudit(changed){db.prepare('insert into audit(uid,action,ref,at) values(?,?,?,?)').run(admin.id,'recipe-catalog-repair',JSON.stringify(changed),Date.now())}
console.log('Catalog repaired',result)
db.close()
