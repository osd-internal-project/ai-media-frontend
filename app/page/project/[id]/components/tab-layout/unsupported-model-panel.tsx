import { useContext, type FC } from "react";
import { Card, Empty, Flex, Typography } from "antd";
import useResponsive from "@/app/hooks/useResponsive";
import { useThemeMode } from "@/app/components/ThemeProvider";
import { formPanel } from "@/app/theme/surface";
import { getThemeConfig } from "@/app/theme/themeConfig";
import ModelSelectCard, { ModelSelectContext } from "./model-select-card";

type Props = {
  /** Model type of the tab that renders this panel (e.g. "video"). */
  tabType: string;
};

/**
 * Shown when the selected model has no form (unknown `sendConfig.type`).
 * Keeps the model picker on screen: the choice is saved per project, so without
 * it the user could not switch away, even after a refresh.
 */
const UnsupportedModelPanel: FC<Props> = ({ tabType }) => {
  const ctx = useContext(ModelSelectContext);
  const { mode } = useThemeMode();
  const { isMobile } = useResponsive();
  const semantic = getThemeConfig(mode).token ?? {};
  const model = ctx?.selectedAIModel;

  // No model yet (loading), or a hidden tab seeing another tab's model.
  if (!model || model.type !== tabType) return null;

  return (
    <Flex style={{ height: "100%", minHeight: 0, padding: isMobile ? 8 : 12 }}>
      <Card
        style={{
          width: isMobile ? "100%" : "clamp(280px, 24vw, 360px)",
          height: "100%",
          overflow: "hidden",
          background: formPanel(mode).bg,
          border: `1px solid ${formPanel(mode).border}`,
          boxShadow: formPanel(mode).shadow,
        }}
        styles={{ body: { padding: 0 } }}
      >
        <ModelSelectCard semantic={semantic} isMobile={isMobile} />
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          style={{ padding: 24 }}
          description={
            <Typography.Text type="secondary">
              {model.name} is not available here yet. Please choose another model.
            </Typography.Text>
          }
        />
      </Card>
    </Flex>
  );
};

export default UnsupportedModelPanel;
