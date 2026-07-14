import fs from "fs/promises";
import path from "path";
import yaml from "yaml";
import { FilographyConfigSchema, FilographyConfig } from "./schema";

/**
 * Search for a filography.yaml file in the current working directory
 * Parse and validate the contents of the file
 * Throw an error if the file is not found or if the contents are invalid
 */
export async function loadConfig(): Promise<FilographyConfig> {
  // Determine the root directory of the project (current working directory)
  const cwd = process.cwd();

  // File names to search for
  const possiblePaths = [
    path.join(cwd, "filography.yaml"),
    path.join(cwd, "filography.yml"),
  ];

  // Locate the configuration file
  let configFilePath: string | null = null;

  for (const path of possiblePaths) {
    try {
      await fs.access(path);
      configFilePath = path;
      break;
    } catch (err) {
      // File not found, continue searching
    }
  }

  // Handle the case where no configuration file is found
  if (!configFilePath) {
    throw new Error(
      "No filography.yaml or filography.yml file found in the current directory.",
    );
  }

  // Read the configuration file as utf-8 string
  const configYaml = await fs.readFile(configFilePath, "utf-8");

  // Parse the YAML contents of the configuration file
  const parsedConfig = yaml.parse(configYaml);

  // Validate the parsed configuration against the defined schema
  const validationResult = FilographyConfigSchema.parse(parsedConfig);

  // Return the validated configuration
  return validationResult;
}
