import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse,evaluate } from 'groq-js';
import { demoContent } from '../example/demo';
import { restaurantQuery } from '../src/lib/queries';
import { createContentLoader } from '../src/lib/content';
import { staticRestaurantRoutes } from '../src/lib/pages';
import { localizableFields, localizedHash } from '../src/types/localization';
import { localizedPath } from '../src/lib/paths';
import { indexableUrls } from '../src/lib/site-index';
import { restaurantConfig } from '../example/restaurant.config';

test('build routes use localized CMS fields, preserve Spanish URLs and exclude unreviewed legal translations', async () => {
  const fixtures = [
    {...demoContent.settings,isFictional:false,_id:'restaurant-settings',_type:'settings',_rev:'s'},
    {...demoContent.story,_id:'restaurant-story',_type:'story',_rev:'st'},
    ...demoContent.pages.map(page=>({...page,_id:'page-'+page.slug,_type:'page',slug:{current:page.slug},_rev:'p'})),
    {...demoContent.pages[0],_id:'page-carta',_type:'page',slug:{current:'carta'},_rev:'m'},
    ...demoContent.categories.map(category=>({...category,_type:'category',_rev:'c'})),
    ...demoContent.dishes.map(dish=>({...dish,_type:'dish',_rev:'d',category:{_ref:dish.categoryId}})),
    {_id:'restaurant-gallery',_type:'gallery',_rev:'g',images:[]},
    {_id:'restaurant-localization',_type:'restaurantLocalization',_rev:'l',enabledLanguages:['en']},
  ];
  const dataset = await Promise.all(fixtures.map(async (doc) => ({
    ...doc,
    translations: [{_key:'en',language:'en',fields:await Promise.all(localizableFields(doc,doc._type).map(async (item,index)=>({
      _key:String(index),path:item.path,sourceHash:await localizedHash(item.source),text:'English '+item.source,origin:'automatic',
    })))}],
  })));
  const raw = await (await evaluate(parse(restaurantQuery),{dataset})).get();
  const configuration={...restaurantConfig,sanity:{projectId:'testproj',dataset:'production'}};
  const get= createContentLoader({configuration,fetchPublished:async()=>raw});
  const result=await get.getContent();
  const routes=staticRestaurantRoutes(result);
  assert.ok(routes.some(route=>route.path==='/' && route.props.page.slug==='inicio'));
  const en=routes.find(route=>route.path==='/en/carta/');
  assert.ok(en?.props.page.title.startsWith('English'));
  assert.equal(en?.alternates.es,'/carta/');
  assert.ok(indexableUrls(result,new URL('https://restaurant.example.test')).some(url=>url.includes('/en/carta/')));
  assert.equal(localizedPath('/carta/#menu',{locale:'en',localizedPaths:new Set(['/carta/'])}),'/en/carta/#menu');
  assert.equal(localizedPath('/privacidad/',{locale:'en',localizedPaths:new Set(['/carta/'])}),'/privacidad/');
  assert.equal(result.localizations?.de,undefined);
  const incomplete = structuredClone(raw);
  incomplete.pages[0].translations = [];
  await assert.rejects(createContentLoader({
    configuration,environment:{SANITY_ALLOW_DEMO_FALLBACK:'true'},mockContent:demoContent,fetchPublished:async()=>incomplete,
  }).getContent(),/versión multilingüe/);
  raw.enabledLanguages = [];
  const disabled=await createContentLoader({configuration,fetchPublished:async()=>raw}).getContent();
  assert.ok(!staticRestaurantRoutes(disabled).some(route=>route.path==='/en/'));
});
