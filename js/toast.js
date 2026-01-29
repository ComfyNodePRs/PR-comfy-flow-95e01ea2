import { app } from "/scripts/app.js";

export const Toast = {
  success: (msg) => {
    app.extensionManager.toast.add({
      severity: "success",
      summary: "Success",
      detail: msg,
      life: 3000,
    });
  },
  info: (msg) => {
    app.extensionManager.toast.add({
      severity: "info",
      summary: "Information",
      detail: msg,
      life: 3000,
    });
  },
  error: (msg) => {
    app.extensionManager.toast.add({
      severity: "error",
      summary: "Error",
      detail: msg,
      life: 3000,
    });
  },
  warn: (msg) => {
    app.extensionManager.toast.add({
      severity: "warn",
      summary: "Warning",
      detail: msg,
      life: 3000,
    });
  },
  alert: (msg) => {
    app.extensionManager.toast.addAlert(msg);
  },
};
