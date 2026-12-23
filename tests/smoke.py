"""Headless end-to-end checks; writes are mocked so no real subscription/rating is created."""
import json,re,sys,os
from playwright.sync_api import sync_playwright
base=os.environ.get('TEST_BASE','http://127.0.0.1:4173/your-energy/')
exercise={'_id':'fixture-a','name':'air bike','target':'abs','bodyPart':'waist','equipment':'body weight','gifUrl':'https://ftp.goit.study/img/power-pulse/gifs/0003.gif','description':'Core exercise','rating':4.2,'burnedCalories':116,'time':3,'popularity':5}
def category(name):return {'name':name,'filter':'Muscles','imgURL':'https://ftp.goit.study/img/power-pulse/filters/abs_bdi0dw.jpg'}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1440,'height':1000})
 errors=[]; requests=[]; failures=[]
 page.on('pageerror', lambda e:errors.append(str(e)))
 def mock(route):
  req=route.request; url=req.url; requests.append((req.method,url,req.post_data))
  if '/quote' in url: data={'quote':'Consistency beats intensity.','author':'Fixture'}
  elif '/filters?' in url: data={'totalPages':2,'results':[category('abs'),category('biceps'),category('quads'),category('traps')]}
  elif req.method=='PATCH': data={**exercise,'rating':4.5}
  elif req.method=='POST': data={'message':'Subscribed'}
  elif '/exercises?' in url: data={'totalPages':3,'results':[] if 'keyword=invalid' in url else [exercise,{**exercise,'_id':'fixture-b','name':'plank'}]}
  elif '/exercises/' in url: data=exercise
  else: return route.continue_()
  route.fulfill(status=200,content_type='application/json',body=json.dumps(data),headers={'Access-Control-Allow-Origin':'*'})
 page.route('https://your-energy.b.goit.study/api/**',mock)
 # Image fixture: prevents external image networking affecting local flow tests
 page.route('https://ftp.goit.study/**',lambda route:route.fulfill(status=200,content_type='image/svg+xml',body='<svg xmlns="http://www.w3.org/2000/svg" width="300" height="240"><rect width="300" height="240" fill="#666"/></svg>'))
 response=page.goto(base,wait_until='domcontentloaded')
 assert response.status==200, response.status
 page.get_by_role('button',name='Show exercises for abs').wait_for()
 assert page.locator('#quote-author').inner_text()=='Fixture'
 page.screenshot(path='/tmp/your-energy-desktop-test.png',full_page=True)
 for width in [375,768,1440]:
  page.set_viewport_size({'width':width,'height':900})
  page.get_by_role('button',name='Show exercises for abs').wait_for()
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), f'horizontal overflow {width}'
  if width==375:
   page.get_by_role('button',name='Open menu').click()
   assert page.get_by_role('link',name='Favorites',exact=True).is_visible()
   page.get_by_role('button',name='Close menu').click()
 print('PASS responsive 375/768/1440, quote, navigation')
 page.get_by_role('button',name='Next page').click()
 page.wait_for_function("document.querySelector('[aria-current=page][aria-label=\"Page 2\"]')!==null")
 page.get_by_role('button',name='Show exercises for abs').click()
 page.get_by_role('button',name='Start air bike').wait_for()
 page.locator('#exercise-search').fill('invalid')
 page.get_by_text('No exercises found. Try a different name.').wait_for()
 page.locator('#exercise-search').fill('')
 page.get_by_role('button',name='Start air bike').wait_for()
 page.get_by_role('button',name='Start air bike').click()
 page.locator('#favorite-toggle').wait_for()
 page.locator('#favorite-toggle').click()
 assert 'Remove' in page.locator('#favorite-toggle').inner_text()
 page.locator('#give-rating').click()
 page.locator('input[name=rate][value="5"]').check()
 page.locator('#rating-email').fill('fixture@example.invalid')
 page.locator('#rating-review').fill('Test review')
 page.get_by_role('button',name='Send rating').click()
 page.get_by_text('Thank you! Your rating was added.').wait_for()
 page.locator('#rating-dialog').wait_for(state='hidden')
 assert any(method=='PATCH' and 'rating' in url and json.loads(body)['rate']==5 for method,url,body in requests)
 print('PASS category pagination, search, empty state, detail modal, rating PATCH (mock)')
 page.get_by_role('link',name='Favorites',exact=True).click()
 page.get_by_role('button',name='Start air bike').wait_for()
 page.reload(); page.get_by_role('button',name='Start air bike').wait_for()
 page.get_by_role('button',name='Remove air bike from favorites').click()
 page.get_by_text('Your favorites list is empty.').wait_for()
 print('PASS favorite persistence and removal')
 page.locator('#subscribe-email').fill('fixture@example.invalid')
 page.get_by_role('button',name='Send',exact=True).click()
 page.get_by_text('Thank you for subscribing!').wait_for()
 assert any(method=='POST' and url.endswith('/subscription') for method,url,body in requests)
 print('PASS subscription POST (mock)')
 assert not errors,errors
 print('PASS no JavaScript page errors')
 browser.close()
