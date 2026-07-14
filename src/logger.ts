import chalk from "chalk";
import { FilographyState, PendingTask } from "./state";
import { getRelativePath } from "./pathHelper";

// will probably need to switch to a TUI so that action items can be actual clickable buttons
// Clicking checklist or JSON items opens te file
// Clicking scripts executes them
// Clicking the url opens it

export function initializeTerminalLogger(state: FilographyState) {
  state.on("state-changed", (tasks: Set<PendingTask>) => {
    // Clear terminal
    console.clear();

    // Print header
    console.log(chalk.bold.blue("\nFilography Watcher Active\n"));

    // Print state
    if (tasks.size > 0) {
      tasks.forEach((task) => {
        // Task ID
        console.log(chalk.magenta(`\n${task.id}\n`));

        // Trigger files
        if (task.triggerFiles.length === 1) {
          console.log(
            `\nTriggered by: ${getRelativePath(task.triggerFiles[0])}\n`,
          );
        } else {
          console.log(`\nTriggered by:\n`);
          task.triggerFiles.forEach((tf) => {
            console.log(`\n${" "} - ${getRelativePath(tf)}\n`);
          });
        }

        // Actions
        // Checklist
        if (task.actionType === "checklist" && task.filesToUpdate) {
          console.log(`\nPending updates:\n`);
          task.filesToUpdate.forEach((ftu) => {
            console.log(
              `${" "} [${ftu.resolved ? "✓" : " "}] ${ftu.resolved ? chalk.dim.strikethrough(getRelativePath(ftu.path)) : getRelativePath(ftu.path)}\n`,
            );
          });
        }

        // Script
        if (task.actionType === "execute-script" && task.scriptToExecute) {
          console.log(`\nExecute script:\n`);
          console.log(
            `(${task.scriptToExecute[1] === "/" ? "root" : task.scriptToExecute[1]}) ${chalk.bgGray.white(task.scriptToExecute[0])}\n`,
          );
        }

        // URL
        if (task.actionType === "open-url" && task.urlToOpen) {
          console.log(`\nOpen URL:\n`);
          console.log(`${chalk.cyan.underline(task.urlToOpen)}\n`);
        }

        // JSON
        if (task.actionType === "verify-json-keys" && task.filesToUpdate) {
          console.log(`\nFiles to compare:\n`);
          task.filesToUpdate.forEach((ftu) => {
            console.log(`${" "} - ${getRelativePath(ftu.path)}\n`);
          });
          console.log(chalk.bgGray.white(`Run Comparison`));
        }
      });
    }
  });
}
