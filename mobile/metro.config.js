// Expo detecta el monorepo (workspaces de npm) y compila @nutri/core y
// @nutri/datos directamente desde su código TypeScript.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
