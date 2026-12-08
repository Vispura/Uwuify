/*
 * Vencord plugin: Uwuify
 */

import { addMessagePreSendListener, removeMessagePreSendListener } from "@api/MessageEvents";
import {
    ApplicationCommandInputType,
    ApplicationCommandOptionType,
    findOption,
    sendBotMessage,
} from "@api/Commands";
import { definePluginSettings } from "@api/Settings";
import definePlugin, { OptionType } from "@utils/types";

type PreSendListener = Parameters<typeof addMessagePreSendListener>[0];
type Mode = "uwu" | "owo";

// Meow

const KAOMOJI_UWU = ["UwU", "uwu", "^w^", ">w<", "^~^", "*~*", ":3", "=3", "UmU", "UvU"];
const KAOMOJI_OWO = ["OwO", "owo", "OvO", "oWo", "O_O", "O_o", "owo?", ">:3"];

const PROTECTED =
    /(```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+|<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>|@everyone|@here|:\w+:)/g;

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function convertWord(word: string, mode: Mode): string {
    let w = word.toLowerCase();

    w = w
        .replace(/[lr]/g, "w")
        .replace(/n([aeiou])/g, "ny$1")
        .replace(/ove/g, "uv")
        .replace(/th(?=[aeiou])/g, "d");

    if (mode === "owo") {

        w = w.replace(/ou/g, "ow").replace(/([^\s])o\b/g, "$1owo");
    }

    return w;
}

function convertText(text: string, mode: Mode, stutterChance: number): string {
    return text.replace(/[A-Za-z']+/g, word => {
        let out = convertWord(word, mode);

        if (word.length > 2 && Math.random() < stutterChance) {
            out = `${out[0]}-${out}`;
        }
        return out;
    })

        .replace(/\.(?=\s|$)/g, "~")
        .replace(/!(?!!)/g, "!!");
}

function uwuify(content: string): string {
    const { mode: selected, stutter, kaomojiChance } = settings.store;
    const mode: Mode = selected === "random" ? pick<Mode>(["uwu", "owo"]) : (selected as Mode);
    const chance = Math.max(0, Math.min(100, stutter)) / 100;

    const parts = content.split(PROTECTED);

    const converted = parts
        .map((part, i) => (i % 2 === 1 ? part : convertText(part, mode, chance)))
        .join("");

    if (Math.random() * 100 >= kaomojiChance) return converted;
    return `${converted} ${pick(mode === "uwu" ? KAOMOJI_UWU : KAOMOJI_OWO)}`;
}

const settings = definePluginSettings({

    enabled: {
        type: OptionType.BOOLEAN,
        description: "Whether UwUifying is currently on",
        default: true,
        hidden: true,
    },
    mode: {
        type: OptionType.SELECT,
        description: "Which flavor to speak in",
        options: [
            { label: "UwU", value: "uwu", default: true },
            { label: "OwO", value: "owo" },
            { label: "Random per message", value: "random" },
        ],
    },
    stutter: {
        type: OptionType.SLIDER,
        description: "Chance (%) that a word gets a cute stutter (h-hello)",
        markers: [0, 10, 20, 30, 40, 50],
        default: 15,
        stickToMarkers: false,
    },
    kaomojiChance: {
        type: OptionType.SLIDER,
        description: "Chance (%) that a random face (UwU, OwO, :3...) is added to the end of a message",
        markers: [0, 10, 20, 30, 40, 50, 75, 100],
        default: 30,
        stickToMarkers: false,
    },
    escapePrefix: {
        type: OptionType.STRING,
        description: "Start a message with this to send it normally (no conversion)",
        default: "\\",
    },
});

        // I hate coding :c

const onPreSend: PreSendListener = (_channelId, msg) => {
    if (!settings.store.enabled || !msg.content) return;

    const escape = settings.store.escapePrefix;
    if (escape && msg.content.startsWith(escape)) {
        msg.content = msg.content.slice(escape.length);
        return;
    }

    msg.content = uwuify(msg.content);
};

export default definePlugin({
    name: "Uwuify",
    description: "Automatically converts everything you send into uwu/owo speak while enabled.",
    authors: [{ name: "You", id: 0n }],
    settings,

    commands: [
        {
            name: "Uwuifyr",
            description: "Turn the Uwuify on or off",
            inputType: ApplicationCommandInputType.BUILT_IN,
            options: [
                {
                    name: "state",
                    description: "on or off",
                    type: ApplicationCommandOptionType.STRING,
                    required: true,
                    choices: [
                        { name: "on", value: "on", label: "on" },
                        { name: "off", value: "off", label: "off" },
                    ],
                },
            ],
            execute: (args, ctx) => {
                const state = findOption<string>(args, "state", "").toLowerCase();

                if (state !== "on" && state !== "off") {
                    return sendBotMessage(ctx.channel.id, { content: "Use `/uwuify on` or `/uwuify off`." });
                }

                settings.store.enabled = state === "on";
                sendBotMessage(ctx.channel.id, {
                    content: state === "on" ? "Uwuify is now **on** UwU" : "Uwuify is now **off**.",
                });
            },
        },
    ],

    start() {
        addMessagePreSendListener(onPreSend);
    },

    stop() {
        removeMessagePreSendListener(onPreSend);
    },
});