// Shared registries so scene modules can add their own actions and forms without importing the app shell.
export const A = {};
export const FORMS = {};
export const act = (name, fn) => { A[name] = fn; };
export const form = (name, fn) => { FORMS[name] = fn; };
let _refresh = () => {};
export const setRefresh = fn => { _refresh = fn; };
export const refresh = () => _refresh();
export const wait = ms => new Promise(r => setTimeout(r, ms));
// places where a module can hook into the shell: the home post-process and the first-run tour
export const hooks = {};
