"""Read-only API integration check against the actual course API."""
import json,urllib.parse,urllib.request
ROOT='https://your-energy.b.goit.study/api'
def get(path,params=None):
    url=ROOT+path+('?' + urllib.parse.urlencode(params) if params else '')
    with urllib.request.urlopen(url,timeout=12) as res:
        assert res.status==200
        return json.load(res)
quote=get('/quote')
assert quote['quote'] and quote['author']
for filter_name,key in [('Muscles','muscles'),('Body parts','bodypart'),('Equipment','equipment')]:
    cats=get('/filters',{'filter':filter_name,'limit':12,'page':1})
    assert cats['results'] and cats['totalPages']>=1
    category=cats['results'][0]['name']
    ex=get('/exercises',{key:category,'limit':10,'page':1})
    assert ex['results'] and ex['totalPages']>=1
    item=ex['results'][0]
    detail=get('/exercises/'+item['_id'])
    assert detail['_id']==item['_id'] and detail['gifUrl']
    print('PASS',filter_name,category,'->',detail['name'])
print('PASS live quote, filter listing, exercises and individual detail')
