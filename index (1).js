/*  

  Made By Lenwy
  Base : Lenwy
  WhatsApp : wa.me/6283829814737
  Telegram : t.me/ilenwy
  Youtube : @Lenwy

  Channel : https://whatsapp.com/channel/0029VaGdzBSGZNCmoTgN2K0u

  Copy Code?, Recode?, Rename?, Reupload?, Reseller? Taruh Credit Ya :D

  Mohon Untuk Tidak Menghapus Watermark Di Dalam Kode Ini

*/

// Import Module
const fs = require("fs");

function writeLog(filename, text) {
    const time = new Date().toLocaleString("id-ID", { hour12: false });
    const log = `[${time}] ${text}\n`;

    if (!fs.existsSync("./logs")) {
        fs.mkdirSync("./logs");
    }

    fs.appendFileSync(`./logs/${filename}`, log);
}

function loadExcludedDB() {
    try {
        return JSON.parse(fs.readFileSync("./database/excludedGroups.json"));
    } catch {
        return { groups: [] };
    }
}

function writeConnLog(text) {
    const time = new Date().toLocaleString("id-ID", { hour12: false });
    const log = `[${time}] ${text}\n`;
    fs.appendFileSync("./logs/connection.log", log);
}

function saveExcludedDB(db) {
    fs.writeFileSync(
        "./database/excludedGroups.json",
        JSON.stringify(db, null, 2),
    );
}
global.mathGame = {};

global.excludedDB = loadExcludedDB();

function addExcludedGroup(groupId) {
    if (!global.excludedDB.groups.includes(groupId)) {
        global.excludedDB.groups.push(groupId);
        saveExcludedDB(global.excludedDB);
    }
}

function removeExcludedGroup(groupId) {
    global.excludedDB.groups = global.excludedDB.groups.filter(
        (id) => id !== groupId,
    );
    saveExcludedDB(global.excludedDB);
}

function isExcludedGroup(groupId) {
    return global.excludedDB.groups.includes(groupId);
}

function loadWelcomeDB() {
    try {
        return JSON.parse(fs.readFileSync("./database/welcome.json"));
    } catch {
        return { groups: [] };
    }
}

function saveWelcomeDB(db) {
    fs.writeFileSync("./database/welcome.json", JSON.stringify(db, null, 2));
}

global.welcomeDB = loadWelcomeDB();

const {
    makeWASocket,
    useMultiFileAuthState,
    fetchLatestBaileysVersion,
} = require("baileys");
const pino = require("pino");
const chalk = require("chalk");
const readline = require("readline");
const { resolve } = require("path");
const { version } = require("os");

// Metode Pairing
const usePairingCode = true;

// Promt Input Terminal
async function question(promt) {
    process.stdout.write(promt);
    const r1 = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    return new Promise((resolve) =>
        r1.question("", (ans) => {
            r1.close();
            resolve(ans);
        }),
    );
}
async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState("./LenwySesi");

    // Versi Terbaru
    const { version, isLatest } = await fetchLatestBaileysVersion();
    console.log(`Lenwy Using WA v${version.join(".")}, isLatest: ${isLatest}`);

    const lenwy = makeWASocket({
        logger: pino({ level: "silent" }),
        printQRInTerminal: !usePairingCode,
        auth: state,
        browser: ["Windows", "Chrome", "10.0.0"],
        version: version,
        syncFullHistory: true,
        generateHighQualityLinkPreview: true,
        getMessage: async (key) => {
            if (store) {
                const msg = await store.loadMessage(key.remoteJid, key.id);
                return msg?.message || undefined;
            }
            return proto.Message.fromObject({});
        },
    });

    // Handle Pairing Code
    if (usePairingCode && !lenwy.authState.creds.registered) {
        try {
            const phoneNumber = await question(
                "☘️ Masukan Nomor Yang Diawali Dengan 62 :\n",
            );
            const code = await lenwy.requestPairingCode(phoneNumber.trim());
            console.log(`🎁 Pairing Code : ${code}`);
        } catch (err) {
            console.error("Failed to get pairing code:", err);
        }
    }
    // Menyimpan Sesi Login
    lenwy.ev.on("creds.update", saveCreds);

    // Informasi Koneksi
    lenwy.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect } = update;

        const statusCode =
            lastDisconnect?.error?.output?.statusCode ||
            lastDisconnect?.error?.output?.payload?.statusCode ||
            0;

        // ====== LOG ======
        writeConnLog(`Connection=${connection}, Code=${statusCode}`);

        if (connection === "close") {
            const shouldReconnect =
                lastDisconnect?.error?.output?.statusCode !== 403;

            if (shouldReconnect) {
                console.log("🔄 Reconnecting...");
                writeConnLog("Reconnecting...");
                await connectToWhatsApp(); // WAJIB pakai await
            } else {
                console.log("⛔ Session invalid. Delete folder session.");
                writeConnLog("SESSION INVALID (403). DELETE SESSION.");
            }
        }

        if (connection === "open") {
            console.log("🟢 Successfully connected!");
            writeConnLog("CONNECTED");
        }
    });

    // Respon Pesan Masuk
    lenwy.ev.on("messages.upsert", async (m) => {
        try {
            const msg = m.messages[0];

            if (!msg.message) return;

            const body =
                msg.message.conversation ||
                msg.message.extendedTextMessage?.text ||
                "";
            const sender = msg.key.remoteJid;

            writeLog(
                "command.log",
                `Msg from ${sender}: ${body.replace(/\n/g, " ")}`,
            );

            const pushname = msg.pushName || "Lenwy";

            // Log Pesan Masuk Terminal
            const listColor = [
                "red",
                "green",
                "yellow",
                "magenta",
                "cyan",
                "white",
                "blue",
            ];
            const randomColor =
                listColor[Math.floor(Math.random() * listColor.length)];

            console.log(
                chalk.yellow.bold("Credit : Lenwy"),
                chalk.green.bold("[ WhatsApp ]"),
                chalk[randomColor](pushname),
                chalk[randomColor](" : "),
                chalk.white(body),
            );

            require("./lenwy")(lenwy, m);
        } catch (err) {
            writeLog("command.log", "ERROR: " + err.message);
        }
    });
    // GRUP YANG AKTIF WELCOME
    function isWelcomeOn(groupId) {
        return global.welcomeDB.groups.includes(groupId);
    }
    module.exports = {
        isWelcomeOn,
        saveWelcomeDB,
        setWelcomeMessage,
        setGoodbyeMessage,
        getWelcomeMessage,
        getGoodbyeMessage,
        isExcludedGroup,
        addExcludedGroup,
        removeExcludedGroup,
    };
    // ====== Fungsi Set/Get Welcome & Goodbye Message ======
    function setWelcomeMessage(groupId, text) {
        let group = global.welcomeDB.groups.find((g) => g.id === groupId);
        if (!group) {
            group = {
                id: groupId,
                welcome: text,
                goodbye: "",
                welcomeOn: true,
                goodbyeOn: false,
            };
            global.welcomeDB.groups.push(group);
        } else group.welcome = text;
        saveWelcomeDB(global.welcomeDB);
    }

    function setGoodbyeMessage(groupId, text) {
        let group = global.welcomeDB.groups.find((g) => g.id === groupId);
        if (!group) {
            group = {
                id: groupId,
                welcome: "",
                goodbye: text,
                welcomeOn: true,
                goodbyeOn: false,
            };
            global.welcomeDB.groups.push(group);
        } else group.goodbye = text;
        saveWelcomeDB(global.welcomeDB);
    }

    function getWelcomeMessage(groupId) {
        const group = global.welcomeDB.groups.find((g) => g.id === groupId);
        return group?.welcome || "👋 Selamat datang @user di *{group}*";
    }

    function getGoodbyeMessage(groupId) {
        const group = global.welcomeDB.groups.find((g) => g.id === groupId);
        return group?.goodbye || "👋 Selamat tinggal @user!";
    }
    // ========== WELCOME & GOODBYE ==========
    lenwy.ev.on("group-participants.update", async (update) => {
        const { id, participants, action } = update;

        writeLog("welcome.log", `Update grup=${id}, action=${action}`);

        // Cari config grup
        const groupConfig = global.welcomeDB.groups.find((g) => g.id === id);
        if (!groupConfig) return;

        try {
            const group = await lenwy.groupMetadata(id);

            for (let user of participants) {
                const userId =
                    typeof user === "string" ? user : user.id || user.jid;
                if (!userId) continue;

                // WELCOME
                if (action === "add" && groupConfig.welcomeOn) {
                    let text =
                        groupConfig.welcome ||
                        "👋 Selamat datang @user di *{group}*";
                    text = text
                        .replace("@user", `@${userId.split("@")[0]}`)
                        .replace("{group}", group.subject);
                    await lenwy.sendMessage(id, { text, mentions: [userId] });
                }

                // GOODBYE
                if (action === "remove" && groupConfig.goodbyeOn) {
                    let text =
                        groupConfig.goodbye || "👋 Selamat tinggal @user!";
                    text = text
                        .replace("@user", `@${userId.split("@")[0]}`)
                        .replace("{group}", group.subject);
                    await lenwy.sendMessage(id, { text, mentions: [userId] });
                }
            }
        } catch (err) {
            writeLog("welcome.log", "ERROR: " + err.message);
        }
    });
    const broadcastDB = JSON.parse(
        fs.readFileSync("./database/broadcast.json"),
    );
    function isConnected(sock) {
        return sock?.ws?.readyState === 1; // 1 = OPEN
    }
    setInterval(
        async () => {
            try {
                if (broadcastDB.status !== "on") return;

                writeLog("broadcast.log", "Broadcast dimulai");

                if (!lenwy.ws || lenwy.ws.readyState !== 1) {
                    writeLog(
                        "broadcast.log",
                        "Socket belum siap, broadcast dibatalkan",
                    );
                    return;
                }

                const groups = await lenwy.groupFetchAllParticipating();
                const groupIds = Object.keys(groups);

                for (let id of groupIds) {
                    if (isExcludedGroup(id)) {
                        writeLog("broadcast.log", `Lewati grup: ${id}`);
                        continue;
                    }

                    await lenwy.sendMessage(id, { text: broadcastDB.message });
                    writeLog("broadcast.log", `Broadcast terkirim ke: ${id}`);
                    await new Promise((res) => setTimeout(res, 500));
                }
            } catch (err) {
                writeLog("broadcast.log", "ERROR: " + err.message);
            }
        },
        5 * 60 * 1000,
    );

    if (!fs.existsSync("./logs")) {
        fs.mkdirSync("./logs");
    }
    process.on("uncaughtException", (err) => {
        writeLog("error.log", "UNCAUGHT: " + err.stack);
    });

    process.on("unhandledRejection", (err) => {
        writeLog("error.log", "UNHANDLED: " + err);
    });
}

// ===================================
// JALANKAN KONEKSI WHATSAPP
// ===================================
async function start() {
    await connectToWhatsApp();
}

start();
