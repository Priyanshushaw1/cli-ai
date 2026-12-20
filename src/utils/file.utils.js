import fs from "fs/promises";
import { CONFIG_DIR, homeDir } from "./constant.js";
import path from "path";
import axios from "axios";

export async function getSettingsFile() {
    try {
        await fs.access(CONFIG_DIR);
    } catch (err) {
        await fs.mkdir(CONFIG_DIR, { recursive: true });
    }

    const SettingsFilepath = path.join(CONFIG_DIR, "settings.json");

    try {
        await fs.access(SettingsFilepath);
        const content = await fs.readFile(SettingsFilepath, "utf-8");
        return JSON.parse(content);
    } catch (err) {
        await fs.writeFile(SettingsFilepath, JSON.stringify({}));
        return {};
    }
}

/**
 * Save API key to settings file
 */
export async function saveapikey(apikey) {
    const SettingsFilepath = path.join(CONFIG_DIR, "settings.json");
    const settingsContent = await getSettingsFile();

    await fs.writeFile(
        SettingsFilepath,
        JSON.stringify({
            ...settingsContent,
            apikey
        })
    );
}

export async function getapikey() {
    const settings = await getSettingsFile();
    const apikey = settings.apikey || null;

    if (!apikey) {
        return {
            error: "API key not found in settings file"
        };
    }

    try {
        await axios.get("https://api.groq.com/openai/v1/models", {
            headers: {
                Authorization: `Bearer ${apikey}`
            }
        });

        return { apikey };

    } catch (err) {
        return {
            error: "Invalid API key"
        };
    }
}
