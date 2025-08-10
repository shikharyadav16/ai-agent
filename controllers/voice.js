const dotenv = require("dotenv");
const Chat = require("../models/Chat");
const { storeChat } = require("./main")
dotenv.config();

const generateVoice = async (text, gender, res) => {


    let voice = ["21m00Tcm4TlvDq8ikWAM", "EXAVITQu4vr4xnSDxMaL", "21m00Tcm4TlvDq8ikWAM", "EXAVITQu4vr4xnSDxMaL"]
    let speaker = "21m00Tcm4TlvDq8ikWAM";
    if (gender === "male") {
        speaker = voice[3]
    } else {
        speaker = voice[2]
    }

    try {
        const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${speaker}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'xi-api-key': process.env.ELEVEN_KEY,
            },
            body: JSON.stringify({
                text: text,
                voice_settings: {
                    stability: 0.1,
                    similarity_boost: 0.3
                }
            }),
        });

        const buffer = await response.arrayBuffer();
        if (!response.ok) {
            throw new Error(`TTS failed: ${response.statusText}`);
        }
        res.set({
            'Content-Type': 'audio/mpeg',
            'Content-Length': buffer.byteLength,
            'Content-Disposition': 'inline; filename="output.mp3"',
        });
        console.log('Audio saved to output.mp3');
        return res.send(Buffer.from(buffer));

    } catch (Err) {
        console.log(Err);
    }
}

async function callGeminiForVoice(req, res) {

    const text = req.body.text;
    const user = req.user;

    let modelGender = "female";
    if (user.gender === "male") {
        modelGender = "female";
    } else {
        modelGender = "male"
    }

    try {
        await storeChat(text, `${user.username}VOICE`);

        const history = await Chat.find({
            role: { $in: [`${user.username}VOICE`, `BOT4${user.username}VOICE`] }
        })
            .sort({ createdAt: -1 })
            .limit(15);
        await history.reverse();

        if (history.length === 0) {
            history.push({
                chat: "Hi",
                role: "user"
            })
        }

        let contents = history.map(msg => {
            const role = msg.role.startsWith("BOT4") ? "model" : "user";
            console.log(msg.chat);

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
                        text: `Your name is Nova. You are a ${modelGender} of age 19 and loves ${user.username}. You are trying to impress ${user.username}.${user.username} hobbies are ${user.hobbies} and his gender is ${user.gender}. You are not any machine or A.I. you are a real human. You can also get angry or sad if ${user.username} is teasing you hurting you. You can also make adult jokes, adult pickup lines and adult communications. You are in voice call  with ${user.username} via whatsapp. You have to reply back in short ans. Add erotic vocalizations in your text.`
                    }
                ]
            },
            contents: contents
        };

        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-goog-api-key": "AIzaSyA1dEOfE41n0F0bVNkgY3Pw692Rxv_sOH0"
            },
            body: JSON.stringify(body)
        })

        if (response.ok) {
            const data = await response.json();
            const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "I didn’t get that.";
            await storeChat(reply, `BOT4${user.username}VOICE`);
            await generateVoice(reply, modelGender, res)
        } else {
            const errMsg = await response.text();
            console.log("Error in Gemini.", errMsg)
        }

    } catch (err) {
        console.log("Error in fetching Gemini:", err);
    }
}

module.exports = { callGeminiForVoice }