export interface CommandResult {
  stdout: string;
  stderr: string;
  exitCode: number;
}

export interface GitCommandRunner {
  run(args: string[], cwd?: string): Promise<CommandResult>;
}
