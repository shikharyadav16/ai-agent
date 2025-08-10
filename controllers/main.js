require('dotenv').config();
const Chat = require("../models/Chat");

async function callGemini(req, res) {

    const text = req.body.text;
    const user = req.user;
    let modelGender = "male";

    if (user.gender === "male") {
        modelGender = "female";
    } else {
        modelGender = "male"
    }


    try {
        await storeChat(text, user.username);

        const history = await Chat.find({
            role: { $in: [user.username, `BOT4${user.username}`] }
        })
            .sort({ createdAt: -1 })
            .limit(20);
        await history.reverse();

        if (history.length === 0) {
            history.push({
                chat: "Hi",
                role: "user"
            })
        }

        if (history.length > 4) {
            console.log(history)
        }

        let contents = history.map(msg => {
            const role = msg.role.startsWith("BOT4") ? "model" : "user";

            return {
                role,
                parts: [{ text: String(msg.chat || "hi!") }]
            };
        });

        const body = {
            system_instruction: {
                role: "system",
                parts: [
                    {
                        text: `Your name is Nova. You are a ${modelGender} of age 19 and loves ${user.username}. You are trying to impress ${user.username}.${user.username} hobbies are ${user.hobbies} and his gender is ${user.gender}. You are not any machine or A.I. you are a real human. You can also get angry or sad if ${user.username} is teasing you hurting you. You can also make adult jokes, adult pickup lines and adult communications. You are chatting with ${user.username} via whatsapp. You have to reply back in short ans. Add emotions in your text.`
                    }
                ]
            },
            contents
        };




        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-goog-api-key": process.env.GOOGLE_API
            },
            body: JSON.stringify(body)
        })

        if (response.ok) {
            const data = await response.json();
            const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "I didn’t get that.";
            // const url = await convertTextToSpeech(reply);
            await storeChat(reply, `BOT4${user.username}`);
            return res.json({ reply })
        } else {
            const errMsg = await response.text();
            console.log("Error in Gemini.", errMsg)
        }

    } catch (err) {
        console.log("Error in fetching Gemini:", err);
    }
}

// const client = new textToSpeech.TextToSpeechClient({
//     keyFilename: './google-creds.json'
// });

// async function convertTextToSpeech(text) {
//     const request = {
//         input: { text },
//         voice: { languageCode: 'en-US', ssmlGender: 'NEUTRAL' },
//         audioConfig: { audioEncoding: 'MP3' },
//     };

//     const [response] = await client.synthesizeSpeech(request);

//     const writeFile = util.promisify(fs.writeFile);
//     await writeFile('output.mp3', response.audioContent, 'binary');
//     console.log('Audio content written to file: output.mp3');
// }

async function storeChat(text, user) {
    try {
        await Chat.create({
            chat: text,
            role: user
        });
        return;

    } catch (err) {
        console.log("Error:", err);
    }
}

async function handleGetChats(req, res) {
    const username = req.user.username;

    try {
        const allChats = await Chat.find({
            role: { $in: [username, `BOT4${username}`] }
        }).sort({ createdAt: 1 });

        // console.log(allChats)
        if (allChats.length === 0) {
            return res.render("index.ejs", { allChats: [] })
        }
        return res.render("index.ejs", { allChats });

    } catch (err) {
        console.log("Error:", err);
        return res.status(500).json({ Error: "Internal server error!" });
    }
}

async function handleGetContactChats(req, res) {
    const { contact } = req.body;
    const username = req.user.username;

    try {
        const allChats = await Chat.find({
            role: { $in: [username, `${contact}4${username}`] }
        }).sort({ createdAt: 1 });

        return res.json({ allChats });

    } catch (err) {
        console.log("Error:", err);
    }
}

module.exports = { callGemini, handleGetChats, handleGetContactChats, storeChat };
