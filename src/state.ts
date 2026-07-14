import { EventEmitter } from "node:events";

export interface PendingTask {
  id: string;
  actionType: "checklist" | "execute-script" | "open-url" | "verify-json-keys";
  triggerFiles: string[];
  filesToUpdate?: { path: string; resolved: boolean }[];
  scriptToExecute?: [string, string]; // [script, execution directory]
  urlToOpen?: string;
}

export class FilographyState extends EventEmitter {
  // Memory bank for pending tasks
  private pendingTasks: Set<PendingTask> = new Set<PendingTask>();

  // Add task to the pending tasks list
  public createTask(task: PendingTask) {
    const exists = this.getTaskById(task.id, true);

    if (exists) {
      // Ensure the "filesToUpdate" are synched
      const existingFilesToUpdate = exists.filesToUpdate ?? [];
      const newFilesToUpdate = task.filesToUpdate ?? [];

      // Remove duplicates
      const resolvedFilesToUpdate = Array.from(
        new Set([...existingFilesToUpdate, ...newFilesToUpdate]),
      );

      this.resolveTask(task.id);

      this.pendingTasks.add({ ...task, filesToUpdate: resolvedFilesToUpdate });
      return;
    }

    this.pendingTasks.add(task);

    // Emit event
    this.emit("state-changed", this.getPendingTasks());
  }

  // Remove task from pending task list
  public resolveTask(taskId: string) {
    const task = this.getTaskById(taskId, true);

    if (task) {
      this.pendingTasks.delete(task);

      // Emit event
      this.emit("state-changed", this.getPendingTasks());
    }
  }

  // Mark single file as resolved
  public markFileAsUpdated(taskId: string, filePath: string) {
    const task = this.getTaskById(taskId, true);

    if (!task) {
      return;
    }

    if (!task.filesToUpdate) {
      console.warn(`Task with ID ${taskId} has no files to update.`);
      this.resolveTask(taskId);

      // Emit event
      this.emit("state-changed", this.getPendingTasks());
      return;
    }

    // Mark individual files as resolved
    task.filesToUpdate = task.filesToUpdate.map((file) =>
      file.path === filePath ? { ...file, resolved: true } : file,
    );

    // Count unresolved files
    const unresolvedCount = task.filesToUpdate.filter(
      (file) => !!file.resolved,
    ).length;

    // Resolve task if all files are resolved
    if (unresolvedCount === 0) {
      this.resolveTask(taskId);
    }

    // Emit event
    this.emit("state-changed", this.getPendingTasks());
  }

  // Get all pending tasks
  public getPendingTasks(): Set<PendingTask> {
    return this.pendingTasks;
  }

  // Clear all pending tasks
  public clearAllPending() {
    this.pendingTasks = new Set<PendingTask>();

    // Emit event
    this.emit("state-changed", this.getPendingTasks());
  }

  // Get task by ID
  public getTaskById(
    taskId: string,
    suppressWarning?: boolean,
  ): PendingTask | null {
    let target;

    for (const task of this.pendingTasks) {
      if (task.id === taskId) {
        target = task;
        break;
      }
    }

    if (target) {
      return target;
    } else {
      if (!suppressWarning) {
        console.warn(`Task with ID ${taskId} not found.`);
      }
      return null;
    }
  }
}
