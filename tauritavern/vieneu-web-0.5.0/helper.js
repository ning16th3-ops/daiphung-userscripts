import { n as helperLoop } from "./chunks/pool-CBrEQdkx.js";
// src/helper.ts
self.onmessage = (e) => {
	self.postMessage("ready");
	helperLoop(e.data);
};
