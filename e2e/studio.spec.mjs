import {test,expect} from '@playwright/test';
const current=page=>page.locator('#root .app:visible');
test('DFA edits, simulation, undo and navigation preserve workspace',async({page})=>{
 await page.goto('/');
 const app=current(page);
 await app.getByLabel('Input string').fill('11');
 await app.getByRole('button',{name:'Run',exact:true}).click();
 await expect(app.locator('.status')).toHaveText('accepted');
 await app.getByRole('button',{name:'+ State',exact:true}).click();
 await expect(app.locator('svg .state')).toHaveCount(3);
 await app.getByRole('button',{name:'Undo',exact:true}).click();
 await expect(app.locator('svg .state')).toHaveCount(2);
 await app.getByRole('button',{name:'NFA workbench',exact:true}).click();
 await expect(current(page).getByRole('heading',{name:'Nondeterministic simulation'})).toBeVisible();
 await current(page).getByRole('button',{name:'DFA workbench',exact:true}).click();
 await expect(current(page).getByLabel('Input string')).toHaveValue('11');
});
test('regex compilation and confirmed DFA handoff',async({page})=>{
 await page.goto('/');await current(page).getByRole('button',{name:'Regex lab',exact:true}).click();
 const app=current(page);await app.getByLabel('Expression A').fill('(0|1)*01');
 await expect(app.getByRole('heading',{name:'02 · Thompson construction'})).toBeVisible();
 page.once('dialog',d=>d.accept());await app.getByRole('button',{name:'Open minimized DFA',exact:true}).click();
 await expect(current(page).getByLabel('Input string')).toBeVisible();
 await current(page).getByLabel('Input string').fill('101');await current(page).getByRole('button',{name:'Run',exact:true}).click();
 await expect(current(page).locator('.status')).toHaveText('accepted');
});
test('CFG Earley witness and PDA stack execution',async({page})=>{
 await page.goto('/');await current(page).getByRole('button',{name:'CFG / PDA / Parsing',exact:true}).click();
 await current(page).getByRole('button',{name:'Open parsing lab',exact:true}).click();
 await current(page).getByRole('button',{name:'Parse input',exact:true}).click();
 await expect(current(page).getByRole('img',{name:'Parse tree'}).or(current(page).locator('svg[aria-label="Parse tree"]'))).toBeVisible();
 await current(page).getByRole('button',{name:'PDA',exact:true}).click();
 await current(page).getByRole('button',{name:'Execute NPDA'}).click();
 await expect(current(page).getByText(/ACCEPTED · .* explored configurations/)).toBeVisible();
});
test('Turing execution, cellular history and CTL counterexample',async({page})=>{
 await page.goto('/');await current(page).getByRole('button',{name:'TM / CA / CTL',exact:true}).click();
 await current(page).getByRole('button',{name:'Execute machine'}).click();
 await expect(current(page).getByText(/ACCEPTED · .* configurations/)).toBeVisible();
 await current(page).getByRole('button',{name:'Cellular automata',exact:true}).click();
 await current(page).getByRole('button',{name:'Generate history'}).click();
 await expect(current(page).getByRole('heading',{name:'02 · Spacetime diagram'})).toBeVisible();
 await current(page).getByRole('button',{name:'Formal verification',exact:true}).click();
 await current(page).getByRole('button',{name:'Model check',exact:true}).click();
 await expect(current(page).getByRole('heading',{name:'PROPERTY VIOLATED'})).toBeVisible();
});
test('exact learner and neural training report different evidence',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Neural automata laboratory',exact:true}).click();
 await current(page).getByRole('button',{name:'Learn exact DFA'}).click();
 await expect(current(page).getByText(/Exact language equivalence established/)).toBeVisible();
 await current(page).getByLabel('Epochs').fill('10');
 await current(page).getByRole('button',{name:'Train neural automaton'}).click();
 await expect(current(page).getByText(/disjoint longer words/)).toBeVisible();
});
test('textbook pages render actual KaTeX markup and internal navigation',async({page})=>{
 await page.goto('/manual/index.html');
 await page.getByRole('link',{name:/Finite automata/}).first().click();
 await expect(page.locator('.katex').first()).toBeVisible();
 await expect(page.locator('.katex-error')).toHaveCount(0);
});

// Playback must move through actual engine frames and stop on manual seeking.
test('DFA animation exposes current state, edge and input position',async({page})=>{
 await page.goto('/');const app=current(page);
 await app.getByLabel('Input string').fill('1010');
 await app.getByRole('button',{name:'Run',exact:true}).click();
 await expect(app.locator('.state.current')).toHaveAttribute('aria-label','Select state q0');
 await app.getByRole('button',{name:'DFA pause',exact:true}).click();
 await app.getByRole('button',{name:'DFA first frame',exact:true}).click();
 await app.getByRole('button',{name:'DFA next frame',exact:true}).click();
 await expect(app.locator('.state.current')).toHaveAttribute('aria-label','Select state q1');
 await expect(app.locator('.live-edge')).toHaveCount(1);
 await expect(app.getByLabel('Input tape')).toContainText('1 / 4 consumed');
 await app.getByRole('button',{name:'DFA play',exact:true}).click();
 await expect(app.locator('.status')).toHaveText('accepted');
 await app.getByRole('button',{name:'Reset',exact:true}).click();
 await expect(app.locator('.state.current')).toHaveCount(0);
});

test('fairness removes starvation counterexample and ranking certifies finite termination',async({page})=>{
 await page.goto('/');await page.getByRole('button',{name:'Formal methods laboratory',exact:true}).click();
 const app=current(page);await app.getByRole('button',{name:'Check LTL property'}).click();
 await expect(app.getByRole('heading',{name:'VIOLATED',exact:true})).toBeVisible();
 await expect(app.getByText('Independent lasso evaluator: property is false on this execution')).toBeVisible();
 await app.getByRole('button',{name:'Justice example'}).click();await app.getByRole('button',{name:'Check LTL property'}).click();
 await expect(app.getByRole('heading',{name:'HOLDS',exact:true})).toBeVisible();
 await app.getByRole('button',{name:'Termination certificates',exact:true}).click();await app.getByRole('button',{name:'Check ranking certificate'}).click();
 await expect(app.getByText(/proved-termination/)).toBeVisible();
});
