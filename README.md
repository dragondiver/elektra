# Elektra

Project page (German and English): <https://dragondiver.github.io/elektra/projekt/>

Blog posts about the project: <https://fhuber.com/en/#p-elektra> (English), <https://fhuber.com/#p-elektra> (German).

A small voice assistant for a living room, built on an ESP32-S3 with a round
touch display. It is a private, non-commercial hobby project for one household.
The firmware is a patched fork of [xiaozhi-esp32](https://github.com/78/xiaozhi-esp32);
the speech and smart-home logic lives in a separate bridge that is not part of
this repository.

The device is called **Elektra**. You wake it with "Hallo ESP" or a tap on the screen.

## The idea

Most voice assistants answer questions. Elektra is meant to be the part of a
household assistant that sits in the room: you talk to it, it talks back, and
it is also where the rest of the system gets a voice.

The household runs a small stack of its own services on a Raspberry Pi. Elektra
is the speaker and screen for that stack:

- **You talk to it.** Wake word or tap, then free conversation in German
  through OpenAI's speech-to-speech model. It can switch lights and blinds, set the
  thermostat, play music on the stereo, and read the weather. Since October 2026 it
  also listens while it speaks, so you can interrupt it.
- **The house talks to it.** A separate task agent (*heim-agent*) takes
  longer jobs, such as "look this up and tell me later", works on them in the
  background and hands the result back. When the result is ready, Elektra shows
  an envelope on its display, and a tap reads it aloud. Reminders appear as
  a bell. A weather warning is spoken right away, but only between 7 and
  22 o'clock and only when nobody is talking to it.
- **A phone assistant can borrow it.** A second voice assistant, reached by
  telephone, can hand its call over to Elektra so you can talk hands-free in
  the room. That part is still being built.

## How the pieces fit together

```mermaid
flowchart LR
    subgraph room["Living room"]
        E["Elektra<br/>ESP32-S3, round display<br/>patched xiaozhi-esp32"]
    end

    subgraph pi["Raspberry Pi at home"]
        B["Bridge<br/>(Python, asyncio)"]
        HA["Home Assistant<br/>lights, blinds, heating"]
        H["heim-agent<br/>task queue + delivery"]
    end

    OAI["OpenAI speech model<br/>(speech in and out, German)"]
    C["Claude<br/>works on queued tasks"]
    P["Phone assistant"]

    E <-->|"WebSocket, Opus 16 kHz"| B
    B <-->|"speech in / out"| OAI
    B <-->|"REST, local only"| HA
    H -->|"reminders, warnings, results"| B
    B -->|"delegate a task"| H
    P -->|"tasks"| H
    H <-->|"queue"| C
    H -->|"result as call-back or mail"| P
```

The device itself is deliberately dumb. It records, plays, draws the ring and
the icons, and listens for the wake word. Everything that needs a decision
happens in the bridge on the Pi, so firmware changes stay small and the logic
can be tested on a laptop.

## Hardware

- [Waveshare ESP32-S3-Touch-LCD-1.85C](https://www.waveshare.com/esp32-s3-touch-lcd-1.85c.htm):
  round 1.85" display, capacitive touch, battery, ES7210 microphone codec with
  two MEMS microphones, speaker.

## What the display shows

A ring carries the state: listening, speaking, thinking. While the device
sleeps, a moon stands in the middle. The battery shows up only when it drops below
30 %. Small icons mark waiting messages (envelope) and reminders (bell).

## What is in this repository

Only the firmware changes, as patches against xiaozhi-esp32:

| File | Purpose |
|---|---|
| `01-touch-anmelden.patch` | Touch handling. Applies to a clean tree but not after 03; the build recipe skips it |
| `02-hi-nach-wake-word.patch` + `hi.ogg` | Local "Hi" right after the wake word, no cloud round trip |
| `03-elektra-display.patch` + `elektra_display.*` | Board support, display ring and icons, battery |
| `04-mikrofon-agc.patch` | Two microphones with source separation (AFE `SR` type) instead of one |
| `05-wake-word-schreibweisen.patch` | Several spellings for the custom wake word, score logging (now only the fallback) |
| `06-wakenet10-hallo-esp.patch` | Wake word "Hallo ESP" with Espressif's WakeNet10 model from esp-sr master |
| `07-geraete-aec.patch` | Full duplex: on-device echo cancellation (AFE `FD` type), so Elektra listens while it speaks |
| `08-wlan-beim-sprechen.patch` | Wi-Fi power saving off while Elektra speaks, so read-outs do not stutter |
| `09-hi-beim-symboltipp.patch` | The same local "Hi" when you tap an envelope or bell |
| `sdkconfig.defaults.rundfunk` | Build configuration |

Build instructions and the pitfalls we ran into are in [`firmware/README.md`](firmware/README.md).

## Wake word: "Hallo ESP" instead of "Elektra"

Espressif ships about 80 ready-made WakeNet models with fixed names. There is
none for "Elektra". Until October 2026 we used the **MultiNet workaround**
(`CustomWakeWord` with the English `mn7_en` command recogniser, six spellings,
threshold 4 %). From 2 m it triggered on 8 to 13 of 20 calls.

We did not ask for a custom model: the name is registered as a trademark by
several companies, and Espressif requires the requester to confirm the rights
to a wake word. Since 4 October 2026 Elektra wakes on **"Hallo ESP"**, a German
WakeNet10 model that Espressif added to esp-sr at the end of September. From
2 m it triggered on 20 of 20 to 21 calls, and an hour of TV in the room caused
no false trigger. The device is still called Elektra; only the wake word
changed. The MultiNet setup stays in `sdkconfig.defaults.rundfunk` as a
commented-out fallback.

## Licence

The patches and our own files are MIT licensed, like the upstream project.
xiaozhi-esp32 is MIT licensed (Shenzhen Xinzhi Future Technology Co., Ltd.).
See [`LICENSE`](LICENSE).
