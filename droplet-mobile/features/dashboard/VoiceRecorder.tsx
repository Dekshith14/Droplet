import { useState, useEffect, useRef } from "react";
import { View, Text, Pressable, ActivityIndicator } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from "react-native-reanimated";
import { Audio } from "expo-av";
import { Mic, Square } from "lucide-react-native";
import Toast from "react-native-toast-message";
import { supabase } from "@/integrations/supabase/client";
import { extractFnError } from "@/lib/dropletMeta";
import { useTheme } from "@/lib/theme";

interface Props {
  onTranscript: (text: string) => void;
}

/**
 * VoiceRecorder Component
 * Handles native audio recording using expo-av.
 * Sends the audio to a Supabase Edge Function for transcription using Groq Whisper.
 */
export default function VoiceRecorder({ onTranscript }: Props) {
  const { isDark } = useTheme();
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [duration, setDuration] = useState(0);

  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(0);

  const scale = useSharedValue(1);
  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Cleanup ONLY on unmount — never on recording state change!
  useEffect(() => {
    return () => {
      clearTimer();
      const active = recordingRef.current;
      recordingRef.current = null;
      if (active) {
        active.stopAndUnloadAsync().catch(() => {});
      }
    };
  }, []);

  // Subtle scale feedback when recording starts/stops
  useEffect(() => {
    scale.value = withTiming(isRecording ? 1.04 : 1, {
      duration: 220,
      easing: Easing.out(Easing.cubic),
    });
  }, [isRecording, scale]);

  async function startRecording() {
    if (recordingRef.current || isRecording) return;
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== "granted") {
        Toast.show({ type: "error", text1: "Microphone permission required" });
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      recordingRef.current = newRecording;
      startedAtRef.current = Date.now();
      setDuration(0);
      setIsRecording(true);

      clearTimer();
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAtRef.current) / 1000);
        setDuration(elapsed);
      }, 250);
    } catch (err) {
      console.error("Failed to start recording", err);
      Toast.show({ type: "error", text1: "Failed to start recording" });
    }
  }

  async function stopRecording() {
    const active = recordingRef.current;
    if (!active) return;

    recordingRef.current = null;
    setIsRecording(false);
    clearTimer();

    try {
      await active.stopAndUnloadAsync();
      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      const uri = active.getURI();
      if (!uri) throw new Error("No recording URI");

      setIsTranscribing(true);

      const formData = new FormData();
      formData.append("file", {
        uri,
        type: "audio/m4a",
        name: "recording.m4a",
      } as any);

      const { data, error } = await supabase.functions.invoke("transcribe", {
        body: formData,
      });

      if (error) {
        const msg = await extractFnError(error, "Transcription service error");
        throw new Error(msg);
      }
      if (data?.error) {
        throw new Error(data.error);
      }
      if (data?.text && data.text.trim()) {
        onTranscript(data.text.trim());
      } else {
        throw new Error("No speech detected. Please try again.");
      }
    } catch (err: any) {
      console.error("Transcription failed", err);
      Toast.show({
        type: "error",
        text1: "Transcription failed",
        text2: err?.message ?? "Try typing instead.",
      });
    } finally {
      setIsTranscribing(false);
      setDuration(0);
    }
  }

  const formatDuration = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (isTranscribing) {
    return (
      <Animated.View
        entering={FadeIn.duration(180)}
        exiting={FadeOut.duration(150)}
        className="items-center rounded-3xl border border-border bg-card px-6 py-12"
      >
        <ActivityIndicator size="large" color={isDark ? "#3b82f6" : "#1d4ed8"} />
        <Text className="mt-4 text-[16px] font-semibold text-foreground">
          Transcribing note
        </Text>
        <Text className="mt-1 text-center text-[13px] text-muted-foreground">
          Converting your voice recording into text
        </Text>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      className="items-center rounded-3xl border border-border bg-card px-6 py-10"
    >
      <Animated.View
        style={indicatorStyle}
        className={`mb-6 h-28 w-28 items-center justify-center rounded-full border ${
          isRecording
            ? "border-primary-border bg-primary-soft"
            : "border-border bg-muted"
        }`}
      >
        {isRecording ? (
          <View className="items-center gap-1">
            <View className="h-2.5 w-2.5 rounded-full bg-primary" />
            <Text
              style={{ fontVariant: ["tabular-nums"] }}
              className="text-[24px] font-semibold text-primary"
            >
              {formatDuration(duration)}
            </Text>
          </View>
        ) : (
          <Mic size={34} color={isDark ? "#94a3b8" : "#64748b"} strokeWidth={1.6} />
        )}
      </Animated.View>

      <Text className="mb-8 px-2 text-center text-[14px] leading-relaxed text-muted-foreground">
        {isRecording
          ? "Recording. Tap stop when you finish."
          : "Describe your win out loud. We will transcribe it so you can review and save."}
      </Text>

      {isRecording ? (
        <Pressable
          onPress={stopRecording}
          accessibilityLabel="Stop recording"
          className="h-14 w-full flex-row items-center justify-center gap-2 rounded-xl bg-foreground active:opacity-85"
        >
          <Square
            size={15}
            color={isDark ? "#0b1120" : "#ffffff"}
            fill={isDark ? "#0b1120" : "#ffffff"}
          />
          <Text className="text-[15px] font-semibold text-background">
            Stop and transcribe
          </Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={startRecording}
          accessibilityLabel="Start recording"
          className="h-14 w-full flex-row items-center justify-center gap-2 rounded-xl bg-primary active:opacity-85"
        >
          <Mic size={18} color="#ffffff" strokeWidth={2} />
          <Text className="text-[15px] font-semibold text-white">
            Start recording
          </Text>
        </Pressable>
      )}
    </Animated.View>
  );
}
