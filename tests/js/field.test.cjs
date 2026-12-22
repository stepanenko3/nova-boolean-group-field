// Loads the built field (dist/js/field.js) with real Vue 3 and the real laravel-nova-ui (Nova 5's
// LaravelNovaUi global). Nova's own mixins and components are small stand-ins.
// Run: npm run build && npm test
const { test } = require("node:test");
const assert = require("node:assert");
const { JSDOM } = require("jsdom");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dom = new JSDOM('<!doctype html><div id="app"></div>', { url: "https://nova.test/nova/resources/products/new", pretendToBeVisual: true, runScripts: "outside-only" });
const win = dom.window;
global.window = win;
for (const key of ["document", "navigator", "Element", "SVGElement", "HTMLElement", "Node"]) global[key] = win[key];
global.requestAnimationFrame = win.requestAnimationFrame.bind(win);
const Vue = require("vue");
const LaravelNovaUi = require("laravel-nova-ui");

// Stand-in for Nova's DependentFormField: `currentField` is the synced field when there is one.
const emitted = [];
const DependentFormField = {
    props: ["field", "resourceName", "resourceId", "showHelpText", "formUniqueId"],
    data: () => ({ syncedField: null }),
    computed: {
        currentField() { return this.syncedField || this.field; },
        currentlyIsReadonly() { return this.currentField.readonly === true; },
        fieldAttribute() { return this.currentField.attribute; },
    },
    created() { this.setInitialValue(); },
    methods: {
        fillIfVisible(formData, attribute, value) { formData.append(attribute, value); },
        emitFieldValueChange(attribute, value) { emitted.push([attribute, value]); },
        onSyncedField() {},
    },
};
const LaravelNova = { DependentFormField, HandlesValidationErrors: { props: ["errors"] } };

const callbacks = [];
Object.assign(win, { Vue, LaravelNova, LaravelNovaUi, Nova: { booting: (cb) => callbacks.push(cb) } });
vm.runInContext(fs.readFileSync(path.join(__dirname, "../../dist/js/field.js"), "utf8"), dom.getInternalVMContext());

const settle = async () => { for (let i = 0; i < 5; i++) { await new Promise((r) => setTimeout(r, 0)); await Vue.nextTick(); } };

async function mount(name, props) {
    const problems = [];
    const host = win.document.createElement("div");
    win.document.body.appendChild(host);
    let instance;
    const app = Vue.createApp({ render: () => Vue.h(Vue.resolveComponent(name), { ...props, ref: (r) => (instance = r) }) });
    callbacks.forEach((cb) => cb(app, {}));
    app.component("DefaultField", { props: ["field", "errors", "fullWidthContent", "showHelpText"], template: "<div><slot name='field' /></div>" });
    app.component("PanelItem", { props: ["index", "field"], template: "<div><slot name='value' /></div>" });
    app.component("IconBoolean", { props: ["value"], template: "<i :data-value='String(value)'></i>" });
    // Nova 5's globals only (no DropdownTrigger there): a missing one fails as an unresolved component.
    app.component("Dropdown", { template: "<div><slot /><slot name='menu' /></div>" });
    app.component("DropdownMenu", { props: ["width"], template: "<div><slot /></div>" });
    app.config.globalProperties.__ = (s) => s;
    app.config.warnHandler = (msg) => problems.push(msg);
    app.config.errorHandler = (err) => problems.push(String(err && err.stack));
    app.mount(host);
    await settle();
    return { host, problems, instance: () => instance };
}

const labels = (host) => [...host.querySelectorAll('[role="checkbox"]')].map((el) => el.textContent.trim());
const headings = (host) => [...host.querySelectorAll("h3")].map((el) => el.textContent.trim());

// What BooleanGroup::options() sends (see tests/BooleanGroupTest.php): names are strings, order as given.
const years = { attribute: "years", options: [
    { name: "2019.q1", label: "Q1" }, { name: "2019.q2", label: "Q2" },
    { name: "2018.q1", label: "Q1" }, { name: "10", label: "Ten" }, { name: "9", label: "Nine" },
], value: { "2019.q2": true, 9: true } };

test("form: keeps the server's order of groups and options (#3)", async () => {
    const form = await mount("form-nova-boolean-group-field", { field: years, errors: {} });
    assert.deepStrictEqual(headings(form.host), ["2019", "2018", "Main"]);
    assert.deepStrictEqual(labels(form.host), ["Q1", "Q2", "Q1", "Ten", "Nine"]);
    const states = [...form.host.querySelectorAll('[role="checkbox"]')].map((el) => el.dataset.state);
    assert.deepStrictEqual(states, ["unchecked", "checked", "unchecked", "unchecked", "checked"]);
    assert.deepStrictEqual(form.problems, []);
});

test("form: toggling, group toggle, toggle all, fill", async () => {
    emitted.length = 0;
    const field = JSON.parse(JSON.stringify(years));
    const form = await mount("form-nova-boolean-group-field", { field, errors: {} });
    const boxes = () => [...form.host.querySelectorAll('[role="checkbox"]')];

    boxes()[0].click();
    await settle();
    assert.strictEqual(boxes()[0].dataset.state, "checked");
    assert.deepStrictEqual(JSON.parse(emitted.at(-1)[1]), { "2019.q1": true, "2019.q2": true, "2018.q1": false, 10: false, 9: true });
    assert.strictEqual(emitted.at(-1)[0], "years");

    form.host.querySelectorAll("h3")[0].click(); // group 2019 all checked -> uncheck both
    await settle();
    assert.deepStrictEqual(boxes().slice(0, 2).map((b) => b.dataset.state), ["unchecked", "unchecked"]);

    [...form.host.querySelectorAll("button")].find((b) => b.textContent.includes("Toggle All")).click();
    await settle();
    assert.ok(boxes().every((b) => b.dataset.state === "checked"));

    const formData = new win.FormData();
    form.instance().fill(formData);
    assert.deepStrictEqual(JSON.parse(formData.get("years")), { "2019.q1": true, "2019.q2": true, "2018.q1": true, 10: true, 9: true });
    assert.deepStrictEqual(field.value, years.value, "the field's value is not mutated");
    assert.deepStrictEqual(form.problems, []);
});

test("form: options replaced by dependsOn() are shown, even without onSyncedField (#4)", async () => {
    const form = await mount("form-nova-boolean-group-field", { field: { attribute: "variant", options: [], value: null }, errors: {} });
    assert.deepStrictEqual(labels(form.host), []);

    // Nova sets the synced field after POSTing the form to the field's sync endpoint.
    form.instance().$.proxy.syncedField = { attribute: "variant", options: [{ name: "15", label: "Red" }, { name: "16", label: "Blue" }], value: null };
    await settle();
    assert.deepStrictEqual(labels(form.host), ["Red", "Blue"]);

    form.host.querySelectorAll('[role="checkbox"]')[1].click();
    await settle();
    form.instance().$.proxy.syncedField = { attribute: "variant", options: [{ name: "16", label: "Blue" }, { name: "17", label: "Green" }], value: null };
    await settle();
    assert.deepStrictEqual(labels(form.host), ["Blue", "Green"]);
    assert.deepStrictEqual([...form.host.querySelectorAll('[role="checkbox"]')].map((b) => b.dataset.state), ["checked", "unchecked"], "keeps what the user checked");
    assert.deepStrictEqual(form.problems, []);
});

test("form: readonly and a JSON string value", async () => {
    const form = await mount("form-nova-boolean-group-field", { field: { ...years, readonly: true, value: '{"2018.q1": true}' }, errors: {} });
    assert.deepStrictEqual([...form.host.querySelectorAll('[role="checkbox"]')].map((b) => b.dataset.state), ["unchecked", "unchecked", "checked", "unchecked", "unchecked"]);
    assert.ok(!form.host.textContent.includes("Toggle All"));
    form.host.querySelectorAll('[role="checkbox"]')[0].click();
    await settle();
    assert.strictEqual(form.host.querySelectorAll('[role="checkbox"]')[0].dataset.state, "unchecked");
    assert.deepStrictEqual(form.problems, []);
});

test("detail and index: order, hideFalseValues, no value text", async () => {
    const detail = await mount("detail-nova-boolean-group-field", { field: years, index: 0 });
    assert.deepStrictEqual(headings(detail.host), ["2019", "2018", "Main"]);
    assert.deepStrictEqual([...detail.host.querySelectorAll("li")].map((li) => li.textContent.trim()), ["Q1", "Q2", "Q1", "Ten", "Nine"]);

    const index = await mount("index-nova-boolean-group-field", { field: { ...years, hideFalseValues: true } });
    assert.deepStrictEqual([...index.host.querySelectorAll("li")].map((li) => li.textContent.trim()), ["Q2", "Nine"]);

    const empty = await mount("detail-nova-boolean-group-field", { field: { ...years, value: null, hideFalseValues: true, noValueText: "No Data" }, index: 0 });
    assert.match(empty.host.textContent, /No Data/);
    assert.deepStrictEqual([...detail.problems, ...index.problems, ...empty.problems], []);
});
