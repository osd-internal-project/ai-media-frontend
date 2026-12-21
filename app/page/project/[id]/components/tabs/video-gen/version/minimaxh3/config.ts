import type {
  VideoModelConfig,
  VideoGeneratePayload,
  VideoFormState,
} from "@/app/page/project/[id]/components/tab-layout/types/generator-config.type";

/**
 * minimaxh3: MiniMax-H3 on Huawei MaaS — first/last frame OR references, never both (doc).
 * Frames go in `image` by position ([first, last]; "" keeps a lone last frame in slot 1),
 * and then `files` is empty so the credit formula does not count references the worker drops.
 */
export const mmh3Config: VideoModelConfig = {
  buildSubmitPayload: (
    values: Record<string, unknown>,
    state: VideoFormState,
    tempTaskId: string,
  ): VideoGeneratePayload => {
    const first = state.refImageFirst[0]?.imagePath ?? "";
    const last = state.refImageLast[0]?.imagePath ?? "";
    const hasFrames = Boolean(first || last);

    return {
      taskId: tempTaskId,
      model: state.selectedAIModel?.modelType ?? undefined,
      prompt: values.prompt as string,
      image: hasFrames ? [first, last] : [],
      files: hasFrames ? [] : state.computedFiles,
      sequentialImageGeneration: "auto",
      resolution: state.selectedResolution,
      maxImages: 0,
      watermark: false,
      ratio: state.selectedRatio,
      projectId: state.projectId,
      userId: state.userId,
      width: state.selectedWidth,
      height: state.selectedHeight,
      imageGenerateType: "",
      typeGenerate: "video",
      duration: state.selectedDuration,
      generateAudio: state.selectedAudio,
      // no draft in the MiniMax-H3 doc
      draft: false,
      organizationId: state.organizationId,
    };
  },
  features: {
    maxDuration: 15,
    uploadMode: "multi-file",
    showDraftMode: false,
    supportAudio: true,
  },
  promptSectionProps: {
    showAiAssist: false,
  },
};
