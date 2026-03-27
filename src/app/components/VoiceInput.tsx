import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Mic, MicOff } from "lucide-react";
import { toast } from "sonner";
import { Capacitor } from "@capacitor/core";
import { SpeechRecognition, type PermissionStatus } from "@capacitor-community/speech-recognition";
import { executeVoiceCommand } from "../lib/api";

interface VoiceInputProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type VoiceEngine = "native" | "web" | "none";

const TXT = {
  noSpeech: "\u672a\u68c0\u6d4b\u5230\u8bed\u97f3\uff0c\u8bf7\u91cd\u8bd5",
  noPermission: "\u8bf7\u5141\u8bb8\u9ea6\u514b\u98ce\u6743\u9650",
  cannotCapture: "\u65e0\u6cd5\u6355\u83b7\u9ea6\u514b\u98ce\uff0c\u8bf7\u68c0\u67e5\u7cfb\u7edf\u9ea6\u514b\u98ce\u6743\u9650",
  serviceNotAllowed: "\u5f53\u524d\u8bbe\u5907\u4e0d\u5141\u8bb8\u8bed\u97f3\u8bc6\u522b\u670d\u52a1",
  unsupportedTip: "\u5f53\u524d\u8bbe\u5907\u8bed\u97f3\u8bc6\u522b\u4e0d\u53ef\u7528\uff0c\u53ef\u76f4\u63a5\u624b\u52a8\u8f93\u5165\u6307\u4ee4",
  handled: "\u5df2\u5904\u7406\uff1a",
  submitFailed: "\u8bed\u97f3\u63d0\u4ea4\u5931\u8d25\uff1a",
  dialogTitle: "\u8bed\u97f3\u8f93\u5165",
  listening: "\u6b63\u5728\u76d1\u542c...",
  startInput: "\u70b9\u51fb\u5f00\u59cb\u8bed\u97f3\u8f93\u5165",
  cancel: "\u53d6\u6d88",
  submitting: "\u63d0\u4ea4\u4e2d...",
  confirm: "\u786e\u8ba4",
  manualPlaceholder: "\u4e0d\u60f3\u7528\u8bed\u97f3\uff1f\u53ef\u76f4\u63a5\u8f93\u5165\u6307\u4ee4\uff0c\u4f8b\u5982\uff1a\u8bb0\u5f55\u652f\u51fa 66 \u4e70\u83dc",
  hint: "\u793a\u4f8b\uff1a\u8bb0\u5f55\u4eca\u5929\u652f\u51fa100\u5143\u4e70\u83dc | \u63d0\u9192\u660e\u5929\u4e0b\u5348\u4f53\u68c0 | \u6dfb\u52a0\u5f85\u529e\u5468\u4e94\u4ea4\u6c34\u7535\u8d39",
};

function isGranted(permission: PermissionStatus) {
  return permission.speechRecognition === "granted";
}

export function VoiceInput({ open, onOpenChange }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [manualInput, setManualInput] = useState("");
  const [recognition, setRecognition] = useState<any>(null);
  const [voiceEngine, setVoiceEngine] = useState<VoiceEngine>("none");
  const webRecognitionRef = useRef<any>(null);

  useEffect(() => {
    let active = true;

    const init = async () => {
      if (typeof window === "undefined") {
        return;
      }

      if (Capacitor.isNativePlatform()) {
        try {
          const avail = await SpeechRecognition.available();
          if (avail.available) {
            await SpeechRecognition.removeAllListeners();

            await SpeechRecognition.addListener("partialResults", ({ matches }) => {
              if (!active) return;
              setTranscript((matches ?? []).join(" ").trim());
            });

            await SpeechRecognition.addListener("listeningState", ({ status }) => {
              if (!active) return;
              setIsListening(status === "started");
            });

            if (active) {
              setVoiceEngine("native");
            }
            return;
          }
          if (active) {
            setVoiceEngine("none");
          }
          return;
        } catch {
          if (active) {
            setVoiceEngine("none");
          }
          return;
        }
      }

      const WebSpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (WebSpeechRecognition) {
        const recognitionInstance = new WebSpeechRecognition();
        recognitionInstance.continuous = true;
        recognitionInstance.interimResults = true;
        recognitionInstance.lang = "zh-CN";

        recognitionInstance.onresult = (event: any) => {
          let interimTranscript = "";
          let finalTranscript = "";

          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const current = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              finalTranscript += `${current} `;
            } else {
              interimTranscript += current;
            }
          }

          setTranscript((finalTranscript || interimTranscript).trim());
        };

        recognitionInstance.onerror = (event: any) => {
          console.error("Voice recognition error:", event.error);
          setIsListening(false);

          if (event.error === "no-speech") {
            toast.error(TXT.noSpeech);
          } else if (event.error === "not-allowed") {
            toast.error(TXT.noPermission);
          } else if (event.error === "audio-capture") {
            toast.error(TXT.cannotCapture);
          } else if (event.error === "service-not-allowed") {
            toast.error(TXT.serviceNotAllowed);
          }
        };

        recognitionInstance.onend = () => {
          setIsListening(false);
        };

        webRecognitionRef.current = recognitionInstance;
        if (active) {
          setRecognition(recognitionInstance);
          setVoiceEngine("web");
        }
      } else if (active) {
        setVoiceEngine("none");
      }
    };

    void init();

    return () => {
      active = false;
      if (webRecognitionRef.current) {
        try {
          webRecognitionRef.current.stop();
        } catch {
          // ignore cleanup error
        }
      }
      if (Capacitor.isNativePlatform()) {
        void SpeechRecognition.removeAllListeners();
      }
    };
  }, []);

  const startNativeListening = async () => {
    const checked = await SpeechRecognition.checkPermissions();
    let granted = isGranted(checked);

    if (!granted) {
      const requested = await SpeechRecognition.requestPermissions();
      granted = isGranted(requested);
    }

    if (!granted) {
      toast.error(TXT.noPermission);
      return;
    }

    const available = await SpeechRecognition.available();
    if (!available.available) {
      toast.error(TXT.unsupportedTip);
      return;
    }

    setTranscript("");
    await SpeechRecognition.start({
      language: "zh-CN",
      maxResults: 1,
      partialResults: true,
      popup: false,
    });
    setIsListening(true);
  };

  const toggleListening = async () => {
    if (voiceEngine === "native") {
      try {
        if (isListening) {
          await SpeechRecognition.stop();
          setIsListening(false);
          return;
        }
        await startNativeListening();
      } catch {
        toast.error(TXT.cannotCapture);
        setIsListening(false);
      }
      return;
    }

    if (voiceEngine === "web" && recognition) {
      if (isListening) {
        recognition.stop();
        setIsListening(false);
        return;
      }

      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          mediaStream.getTracks().forEach((track) => track.stop());
        }

        recognition.start();
        setIsListening(true);
        setTranscript("");
      } catch {
        toast.error(TXT.noPermission);
      }
      return;
    }

    toast.message(TXT.unsupportedTip);
  };

  const handleSubmit = async () => {
    const content = transcript.trim() || manualInput.trim();
    if (!content) {
      return;
    }

    try {
      setIsSubmitting(true);
      const result = await executeVoiceCommand(content);
      toast.success(result.message || `${TXT.handled}${content}`);
      onOpenChange(false);
      setTranscript("");
      setManualInput("");
    } catch (error) {
      const message = error instanceof Error ? error.message : "\u540e\u7aef\u8bf7\u6c42\u5931\u8d25";
      toast.error(`${TXT.submitFailed}${message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isListening) {
      if (voiceEngine === "native") {
        void SpeechRecognition.stop();
      } else if (voiceEngine === "web" && recognition) {
        recognition.stop();
      }
    }

    setIsListening(false);
    setTranscript("");
    setManualInput("");
    setIsSubmitting(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{TXT.dialogTitle}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-col items-center justify-center py-8">
            <Button
              onClick={() => void toggleListening()}
              size="lg"
              variant={isListening ? "destructive" : "default"}
              disabled={isSubmitting}
              className={`rounded-full h-24 w-24 ${isListening ? "animate-pulse" : ""}`}
            >
              {isListening ? <MicOff className="h-12 w-12" /> : <Mic className="h-12 w-12" />}
            </Button>
            <p className="mt-4 text-sm text-gray-600">
              {isListening ? TXT.listening : voiceEngine === "none" ? TXT.unsupportedTip : TXT.startInput}
            </p>
          </div>

          {transcript && (
            <div className="p-4 bg-gray-50 rounded-lg min-h-[100px]">
              <p className="text-sm text-gray-700">{transcript}</p>
            </div>
          )}

          <Textarea
            value={manualInput}
            onChange={(event) => setManualInput(event.target.value)}
            placeholder={TXT.manualPlaceholder}
            className="min-h-[92px]"
          />

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={handleClose}>
              {TXT.cancel}
            </Button>
            <Button
              onClick={() => void handleSubmit()}
              disabled={!(transcript.trim() || manualInput.trim()) || isSubmitting}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {isSubmitting ? TXT.submitting : TXT.confirm}
            </Button>
          </div>

          <p className="text-xs text-gray-500 text-center">{TXT.hint}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
