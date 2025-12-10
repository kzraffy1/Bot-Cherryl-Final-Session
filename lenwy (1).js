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
require("./len");
require("./database/Menu/LenwyMenu");

// ====== GLOBAL GROUP WELCOME CONFIG ======
//global.welcomeGroup = [
//"120363404636433148@g.us",
// Isi dengan ID grup yang ingin memakai welcome
// Contoh:
// "120363025435@g.us"
//];
const {
    isWelcomeOn,
    saveWelcomeDB,
    setWelcomeMessage,
    setGoodbyeMessage,
    getWelcomeMessage,
    getGoodbyeMessage,
    isExcludedGroup,
    addExcludedGroup,
    removeExcludedGroup,
} = require("./index");

const { downloadContentFromMessage } = require("baileys");
const { downloadMediaMessage } = require("baileys");

async function downloadMedia(msg) {
    try {
        const type = Object.keys(msg.message)[0];
        const stream = await downloadContentFromMessage(
            msg.message[type],
            type.replace("Message", ""),
        );

        let buffer = Buffer.from([]);
        for await (const chunk of stream) {
            buffer = Buffer.concat([buffer, chunk]);
        }
        return buffer;
    } catch (e) {
        console.log("Download media error:", e);
        return null;
    }
}
const fs = require("fs");
const broadcastDB = JSON.parse(fs.readFileSync("./database/broadcast.json"));
const FormData = require("form-data");
const axios = require("axios");

// Import Scrape
const Ai4Chat = require("./scrape/Ai4Chat");
const tiktok2 = require("./scrape/Tiktok");

// Konversi
const sharp = require("sharp");
const ffmpeg = require("fluent-ffmpeg");
//const fs = require('fs');
const { tmpdir } = require("os");
const { join } = require("path");

// Image → WebP
async function imageToWebp(buffer) {
    return await sharp(buffer)
        .resize(512, 512, { fit: "contain" })
        .webp()
        .toBuffer();
}

// Video → WebP (max 10 detik)
function videoToWebp(buffer) {
    return new Promise((resolve, reject) => {
        const input = join(tmpdir(), `input_${Date.now()}.mp4`);
        const output = join(tmpdir(), `output_${Date.now()}.webp`);
        fs.writeFileSync(input, buffer);

        ffmpeg(input)
            .inputOptions("-t 10")
            .outputOptions([
                "-vcodec libwebp",
                "-vf scale=512:512:force_original_aspect_ratio=decrease,fps=15",
                "-loop 0",
                "-preset default",
                "-an",
                "-vsync 0",
            ])
            .toFormat("webp")
            .save(output)
            .on("end", () => {
                const webpBuffer = fs.readFileSync(output);
                fs.unlinkSync(input);
                fs.unlinkSync(output);
                resolve(webpBuffer);
            })
            .on("error", (err) => {
                fs.unlinkSync(input);
                reject(err);
            });
    });
}

// Fungsi Auto-Sticker
async function autoSticker(lenwy, chatId, msg) {
    try {
        if (!msg.message.imageMessage && !msg.message.videoMessage) return;

        const buffer = await downloadMedia(msg);
        if (!buffer || buffer.length === 0) return;

        let stickerBuffer;
        if (msg.message.imageMessage) {
            stickerBuffer = await imageToWebp(buffer);
        } else if (msg.message.videoMessage) {
            stickerBuffer = await videoToWebp(buffer);
        }

        await lenwy.sendMessage(
            chatId,
            { sticker: stickerBuffer },
            { quoted: msg },
        );
    } catch (e) {
        console.log("Auto-sticker error:", e);
    }
}

module.exports = async (lenwy, m) => {
    const msg = m.messages[0];
    if (!msg.message) return;
    function getSender(msg) {
        // PRIORITAS 1 — remoteJidAlt (nomor asli)
        if (msg.key.remoteJidAlt) return msg.key.remoteJidAlt;

        // PRIORITAS 2 — pesan grup normal
        if (msg.key.participant) return msg.key.participant;

        // PRIORITAS 3 — reply / mention / extended
        if (msg.message?.extendedTextMessage?.contextInfo?.participant)
            return msg.message.extendedTextMessage.contextInfo.participant;

        // PRIORITAS 4 — participant di beberapa jenis pesan media
        if (msg.participant) return msg.participant;

        // PRIORITAS 5 — fallback (remoteJid → LID → dinormalisasi)
        return msg.key.remoteJid;
    }
    async function getTrueJid(jid, conn) {
        // Jika sudah WA format
        if (jid.includes("@s.whatsapp.net")) return jid;

        // Jika masih LID
        const wa = await conn.onWhatsApp(jid.replace("@lid", ""));
        if (wa && wa[0] && wa[0].jid) return wa[0].jid;

        return jid;
    }
    //console.log("===== RAW MESSAGE START =====");
    //console.log(JSON.stringify(msg, null, 2));
    //console.log("===== RAW MESSAGE END =====");
    const body =
        msg.message.conversation || msg.message.extendedTextMessage?.text || "";
    const chatId = msg.key.remoteJid;
    // FIX: Ambil pengirim sebenarnya dari semua kemungkinan
    let sender = getSender(msg)
        .replace(/@c.us$/, "@s.whatsapp.net")
        .replace(/@lid$/, "@s.whatsapp.net");

    const pushname = msg.pushName || "Lenwy";
    const args = body.slice(1).trim().split(" ");
    const command = args.shift().toLowerCase();
    const q = args.join(" ");

    if (!body.startsWith(prefix)) return;

    const lenwyreply = (teks) =>
        lenwy.sendMessage(chatId, { text: teks }, { quoted: msg });
    const isGroup = chatId.endsWith("@g.us");
    console.log("Sender:", sender);
    console.log("Admin List:", global.admin);
    const isAdmin = global.admin.includes(sender);
    const menuImage = fs.readFileSync(image);
    // ================= AUTO STICKER ===================
    if (msg.message.imageMessage || msg.message.videoMessage) {
        await autoSticker(lenwy, chatId, msg);
    }
    if (body === "!s" || body === "!sticker") {
        try {
            let quoted = msg.message?.extendedTextMessage?.contextInfo;

            if (!quoted || !quoted.quotedMessage)
                return lenwyreply("⚠ *Reply foto/video pakai !s*");

            const fakeMsg = {
                key: {
                    remoteJid: chatId,
                    id: quoted.stanzaId,
                },
                message: quoted.quotedMessage,
            };

            const buffer = await downloadMedia(fakeMsg);

            if (!buffer) return lenwyreply("⚠ Gagal mengunduh media.");

            await lenwy.sendMessage(
                chatId,
                { sticker: buffer },
                { quoted: msg },
            );
        } catch (e) {
            console.log("Sticker command error:", e);
            lenwyreply("⚠ Gagal membuat sticker.");
        }
    }
    switch (command) {
        // Rename Group
        case "grename":
            if (!isGroup) return lenwyreply("⚠ Fitur hanya untuk grup!");
            if (!isAdmin) return lenwyreply("⚠ Hanya admin!");

            if (!q) return lenwyreply("⚠ Contoh: !rename Nama Grup Baru");

            try {
                await lenwy.groupUpdateSubject(chatId, q);
                lenwyreply(`✔ Nama grup berhasil diubah menjadi:\n*${q}*`);
            } catch (e) {
                console.log("Rename error:", e);
                lenwyreply("⚠ Gagal mengubah nama grup.");
            }
            break;
        // SET WELCOME
        case "setwelcome":
            if (!isGroup) return lenwyreply("⚠ Hanya grup!");
            if (!isAdmin) return lenwyreply("⚠ Hanya admin!");
            if (!q)
                return lenwyreply(
                    "⚠ Contoh: !setwelcome Selamat datang @user di grup kita!",
                );
            setWelcomeMessage(chatId, q);
            lenwyreply("✔ Pesan welcome berhasil diubah!");
            break;

        case "setgoodbye":
            if (!isGroup) return lenwyreply("⚠ Hanya grup!");
            if (!isAdmin) return lenwyreply("⚠ Hanya admin!");
            if (!q)
                return lenwyreply("⚠ Contoh: !setgoodbye Sampai jumpa @user!");
            setGoodbyeMessage(chatId, q);
            lenwyreply("✔ Pesan goodbye berhasil diubah!");
            break;
        // ON OFF WELCOME & GOODBYE
        case "welcome":
        case "goodbye": {
            // ambil groupConfig
            let groupConfig = global.welcomeDB.groups.find(
                (g) => g.id === chatId,
            );
            if (!groupConfig)
                return lenwyreply("⚠ Grup belum terdaftar di database!");

            if (command === "welcome") {
                if (q === "on") {
                    groupConfig.welcomeOn = true;
                    saveWelcomeDB(global.welcomeDB);
                    return lenwyreply("🟢 Welcome aktif!");
                }
                if (q === "off") {
                    groupConfig.welcomeOn = false;
                    saveWelcomeDB(global.welcomeDB);
                    return lenwyreply("🔴 Welcome nonaktif!");
                }
                return lenwyreply(
                    `Status Welcome: ${groupConfig.welcomeOn ? "ON" : "OFF"}\nGunakan: !welcome on/off`,
                );
            }

            if (command === "goodbye") {
                if (q === "on") {
                    groupConfig.goodbyeOn = true;
                    saveWelcomeDB(global.welcomeDB);
                    return lenwyreply("🟢 Goodbye aktif!");
                }
                if (q === "off") {
                    groupConfig.goodbyeOn = false;
                    saveWelcomeDB(global.welcomeDB);
                    return lenwyreply("🔴 Goodbye nonaktif!");
                }
                return lenwyreply(
                    `Status Goodbye: ${groupConfig.goodbyeOn ? "ON" : "OFF"}\nGunakan: !goodbye on/off`,
                );
            }
            break;
        }

        case "id":
            if (!isGroup) return lenwyreply("⚠ Fitur ini hanya untuk grup.");
            lenwyreply(`🆔 *GROUP ID:*\n${chatId}`);
            break;
        // ID GROUP
        case "id":
            {
                if (!isGroup)
                    return lenwyreply(
                        "⚠ Fitur ini hanya dapat digunakan di dalam grup.",
                    );

                lenwyreply(`🆔 *GROUP ID:*\n${chatId}`);
            }
            break;

        // Menu
        case "menu":
            {
                await lenwy.sendMessage(
                    chatId,
                    {
                        image: menuImage,
                        caption: lenwymenu,
                        mentions: [sender],
                    },
                    { quoted: msg },
                );
            }
            break;

        // Broadcast
        case "bc":
            {
                if (!isAdmin) return lenwyreply(mess.admin);
                if (!q) return lenwyreply("⚠ Contoh: !bc Jual baju bekas 3k");

                lenwyreply("📢 Sebentar Ya Sayangg...");

                try {
                    const groups = await lenwy.groupFetchAllParticipating();
                    const groupIds = Object.keys(groups);

                    for (let id of groupIds) {
                        if (isExcludedGroup(id)) continue; // skip grup yang dikecualikan
                        await lenwy.sendMessage(id, {
                            text: `${q}`,
                        });

                        await new Promise((res) => setTimeout(res, 500)); // Anti spam
                    }

                    lenwyreply("✔ *Udah Aku Sebar Ya Sayangg😁😘!*");
                } catch (error) {
                    console.error(error);
                    lenwyreply("⚠ Terjadi kesalahan saat mengirim broadcast.");
                }
            }
            break;

        // Command Broadcast On/Off
        case "broadcast":
            if (!isAdmin) return lenwyreply("⚠ Hanya admin!");
            if (q === "on") {
                broadcastDB.status = "on";
                fs.writeFileSync(
                    "./database/broadcast.json",
                    JSON.stringify(broadcastDB, null, 2),
                );
                lenwyreply("🟢 Broadcast aktif!");
            } else if (q === "off") {
                broadcastDB.status = "off";
                fs.writeFileSync(
                    "./database/broadcast.json",
                    JSON.stringify(broadcastDB, null, 2),
                );
                lenwyreply("🔴 Broadcast nonaktif!");
            } else {
                lenwyreply(
                    `Status Broadcast: ${broadcastDB.status.toUpperCase()}\nGunakan: !broadcast on/off`,
                );
            }
            break;

        // Set Broadcast Message
        case "setbc":
            if (!isAdmin) return lenwyreply("⚠ Hanya admin!");
            if (!q) return lenwyreply("⚠ Contoh: !setbc Pesan broadcast");

            broadcastDB.message = q;
            fs.writeFileSync(
                "./database/broadcast.json",
                JSON.stringify(broadcastDB, null, 2),
            );
            lenwyreply("✔ Pesan broadcast berhasil diubah!");
            break;
        // Pengecualian Grup Yang Akan Di Broadcast
        case "exclude":
            if (!isAdmin) return lenwyreply("⚠ Hanya admin!");
            if (!isGroup) return lenwyreply("⚠ Hanya untuk grup!");

            if (q === "add") {
                addExcludedGroup(chatId);
                lenwyreply("✔ Grup ini berhasil dikecualikan dari broadcast!");
            } else if (q === "remove") {
                removeExcludedGroup(chatId);
                lenwyreply("✔ Grup ini sudah bisa menerima broadcast lagi!");
            } else if (q === "list") {
                lenwyreply(
                    `📋 Daftar grup yang dikecualikan:\n${global.excludedDB.groups.join("\n") || "Tidak ada"}`,
                );
            } else {
                lenwyreply("⚠ Gunakan: !exclude add/remove/list");
            }
            break;

        // Tambah Admin
        case "addadmin":
            {
                if (!isAdmin)
                    return lenwyreply("⚠ Perintah hanya untuk admin!");

                const nomor = q.replace(/[^0-9]/g, "");
                if (!nomor)
                    return lenwyreply("⚠ Contoh: !addadmin 6281234567890");

                const jid = nomor + "@s.whatsapp.net";

                if (global.admin.includes(jid))
                    return lenwyreply("✔ Nomor itu sudah admin.");

                global.admin.push(jid);

                lenwyreply(`✔ Admin baru ditambahkan:\n• ${jid}`);
            }
            break;

        // Hanya Admin
        case "admin":
            {
                if (!isAdmin) return lenwyreply(mess.admin); // COntoh Penerapan Hanya Admin
                lenwyreply("🎁 *Kamu Adalah Admin*"); // Admin Akan Menerima Pesan Ini
            }
            break;

        // Hanya Group
        case "group":
            {
                if (!isGroup) return lenwyreply(mess.group); // Contoh Penerapan Hanya Group
                lenwyreply("🎁 *Kamu Sedang Berada Di Dalam Grup*"); // Pesan Ini Hanya Akan Dikirim Jika Di Dalam Grup
            }
            break;

        // Rate & Funny
        case "rate":
            {
                if (!q)
                    return lenwy.sendMessage(chatId, {
                        text: "Mau nilai apa? contoh: *!rate aku ganteng gak*",
                    });

                let r = Math.floor(Math.random() * 100) + 1;
                lenwy.sendMessage(chatId, {
                    text: `📊 *Rate untuk "${q}"* = *${r}%*`,
                });
            }
            break;

        // AI Chat
        case "ai":
            {
                if (!q) return lenwyreply("Mau Nanya apa *Sayangg??*");
                lenwyreply(mess.wait);
                try {
                    const lenai = await Ai4Chat(q);
                    await lenwyreply(`*Cherryl AI*\n\n${lenai}`);
                } catch (error) {
                    console.error("Error:", error);
                    lenwyreply(mess.error);
                }
            }
            break;

        case "ttdl":
            {
                if (!q) return lenwyreply("⚠ *Mana Link Tiktoknya?*");
                lenwyreply(mess.wait);
                try {
                    const result = await tiktok2(q); // Panggil Fungsi Scraper

                    // Kirim Video
                    await lenwy.sendMessage(
                        chatId,
                        {
                            video: { url: result.no_watermark },
                            caption: `*🎁 Lenwy Tiktok Downloader*`,
                        },
                        { quoted: msg },
                    );
                } catch (error) {
                    console.error("Error TikTok DL:", error);
                    lenwyreply(mess.error);
                }
            }
            break;

        case "igdl":
            {
                if (!q) return lenwyreply("⚠ *Mana Link Instagramnya?*");
                try {
                    lenwyreply(mess.wait);

                    // Panggil API Velyn
                    const apiUrl = `https://www.velyn.biz.id/api/downloader/instagram?url=${encodeURIComponent(q)}`;
                    const response = await axios.get(apiUrl);

                    if (!response.data.status || !response.data.data.url[0]) {
                        throw new Error("Link tidak valid atau API error");
                    }

                    const data = response.data.data;
                    const mediaUrl = data.url[0];
                    const metadata = data.metadata;

                    // Kirim Media
                    if (metadata.isVideo) {
                        await lenwy.sendMessage(
                            chatId,
                            {
                                video: { url: mediaUrl },
                                caption:
                                    `*Instagram Reel*\n\n` +
                                    `*Username :* ${metadata.username}\n` +
                                    `*Likes :* ${metadata.like.toLocaleString()}\n` +
                                    `*Comments :* ${metadata.comment.toLocaleString()}\n\n` +
                                    `*Caption :* ${metadata.caption || "-"}\n\n` +
                                    `*Source :* ${q}`,
                            },
                            { quoted: msg },
                        );
                    } else {
                        await lenwy.sendMessage(
                            chatId,
                            {
                                image: { url: mediaUrl },
                                caption:
                                    `*Instagram Post*\n\n` +
                                    `*Username :* ${metadata.username}\n` +
                                    `*Likes :* ${metadata.like.toLocaleString()}\n\n` +
                                    `*Caption :* ${metadata.caption || "-"}`,
                            },
                            { quoted: msg },
                        );
                    }
                } catch (error) {
                    console.error("Error Instagram DL:", error);
                    lenwyreply(mess.error);
                }
            }
            break;

        // Game Tebak Angka
        case "tebakangka":
            {
                const target = Math.floor(Math.random() * 100);
                lenwy.tebakGame = { target, sender };
                lenwyreply("*Tebak Angka 1 - 100*\n*Ketik !tebak [Angka]*");
            }
            break;

        case "tebak":
            {
                if (!lenwy.tebakGame || lenwy.tebakGame.sender !== sender)
                    return;
                const guess = parseInt(args[0]);
                if (isNaN(guess)) return lenwyreply("❌ *Masukkan Angka!*");

                if (guess === lenwy.tebakGame.target) {
                    lenwyreply(`🎉 *Tebakkan Kamu Benar!*`);
                    delete lenwy.tebakGame;
                } else {
                    lenwyreply(
                        guess > lenwy.tebakGame.target
                            ? "*Terlalu Tinggi!*"
                            : "*Terlalu rendah!*",
                    );
                }
            }
            break;

        case "quote":
            {
                const quotes = [
                    "Jangan menyerah, hari buruk akan berlalu.",
                    "Kesempatan tidak datang dua kali.",
                    "Kamu lebih kuat dari yang kamu kira.",
                    "Hidup ini singkat, jangan sia-siakan.",
                ];
                const randomQuote =
                    quotes[Math.floor(Math.random() * quotes.length)];
                lenwyreply(`*Quote Hari Ini :*\n_"${randomQuote}"_`);
            }
            break;

        default: {
            lenwyreply(mess.default);
        }
    }
};
