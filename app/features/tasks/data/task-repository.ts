import type { Task, TaskCreateInput, TaskStatus, TaskUpdateInput } from "../types";

export interface TaskRepository {
  list(): Promise<Task[]>;
  create(input: TaskCreateInput): Promise<Task>;
  update(id: string, input: TaskUpdateInput): Promise<Task>;
  moveStatus(id: string, status: TaskStatus): Promise<Task>;
  remove(id: string): Promise<void>;
}
