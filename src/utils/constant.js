import os from "os"
import path from "path"

export const homeDir = os.homedir()

export const CONFIG_DIR = path.join(homeDir, ".beta")