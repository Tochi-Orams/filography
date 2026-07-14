import chokidar from "chokidar";
import { loadConfig } from "./loadConfig";
import { FilographyState } from "./state";
import { initializeTerminalLogger } from "./logger";
import picomatch from "picomatch";

export async function startFilography() {
  try {
    // Load the configuration file
    const config = await loadConfig();
    console.log(`Starting Filography for project: ${config.project}`);

    // Initialize state manager
    const state = new FilographyState();

    // Initialize logger
    initializeTerminalLogger(state);

    // Set up watchers for each rule in the configuration
    config.rules.forEach((rule) => {
      // Files to watch
      const targetFiles = [
        ...rule.watch,
        ...(rule.requiresUpdateIn ? rule.requiresUpdateIn : []),
      ];

      const watcher = chokidar.watch(targetFiles, {
        ignored: rule.ignore,
        persistent: true,
      });

      // Listen to change events and handle them according to the rules
      watcher.on("change", (changedPath) => {
        // Normalize path
        const normalizedPath = changedPath.replace(/\\/g, "/");

        // Determine if the change is a trigger or a resolution
        const isTrigger = picomatch.isMatch(normalizedPath, rule.watch);
        const isResolution = rule.requiresUpdateIn
          ? picomatch.isMatch(normalizedPath, rule.requiresUpdateIn)
          : false;

        // Handle bilateral dependencies
        const triggerFiles = rule.bilateral
          ? [
              ...rule.watch,
              ...(rule.requiresUpdateIn ? rule.requiresUpdateIn : []),
            ]
          : rule.watch;

        const filesToUpdate = (
          rule.bilateral
            ? [
                ...rule.watch,
                ...(rule.requiresUpdateIn ? rule.requiresUpdateIn : []),
              ].filter((file) => file !== normalizedPath)
            : rule.requiresUpdateIn
        )?.map((file) => ({ path: file, resolved: false }));

        // Handle triggers
        if (isTrigger) {
          // Add task to state
          switch (rule.actionType) {
            case "checklist":
              state.createTask({
                id: rule.id,
                actionType: "checklist",
                triggerFiles,
                filesToUpdate,
              });
              break;
            case "execute-script":
              state.createTask({
                id: rule.id,
                actionType: "execute-script",
                triggerFiles,
                scriptToExecute:
                  rule.script && rule.scriptDirectory
                    ? [rule.script, rule.scriptDirectory]
                    : undefined,
              });
              break;
            case "open-url":
              state.createTask({
                id: rule.id,
                actionType: "open-url",
                triggerFiles,
                urlToOpen: rule.url,
              });
              break;
            case "verify-json-keys":
              state.createTask({
                id: rule.id,
                actionType: "verify-json-keys",
                triggerFiles, // JSON to check against
                filesToUpdate, // JSON to verify (one or many)
              });
              break;
          }
        }

        // Handle resolutions
        if (isResolution) {
          if (
            rule.actionType === "checklist" &&
            filesToUpdate?.map((f) => f.path).includes(normalizedPath)
          ) {
            state.markFileAsUpdated(rule.id, normalizedPath);
          }
        }
      });
    });
  } catch (error) {
    console.error("Error starting Filography:", error);
  }
}
