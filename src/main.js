import { getSettingsFile, saveapikey, getapikey } from "./utils/file.utils.js";
import rl from "./utils/readline.js"
import initGraph from "./ai/graph/graph.js";

async function main() {
    const settings = await getSettingsFile()
    
    if(!settings.apikey) {
        const apikey = await rl.question("please enter your api key: ")

        await saveapikey(apikey)
    }

    const response = await getapikey()
    if(response.error){
        console.error("Invalid or expired api key")
        const apikey = await rl.question("please enter your API key:")
        await saveapikey(apikey)
        return main()
    }

    const apikey = response.apikey

    await initGraph()

    
    rl.close()
}

export default main