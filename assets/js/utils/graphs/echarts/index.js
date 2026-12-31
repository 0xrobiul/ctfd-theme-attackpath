import * as echarts from "echarts/core";
import { LineChart } from "echarts/charts";
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  LegendComponent,
  ToolboxComponent,
  DataZoomComponent,
} from "echarts/components";
// Features like Universal Transition and Label Layout
import { LabelLayout, UniversalTransition } from "echarts/features";
// Import the Canvas renderer
// Note that introducing the CanvasRenderer or SVGRenderer is a required step
import { CanvasRenderer } from "echarts/renderers";
import { token } from "../../../attackpath/options";

// Register the required components
echarts.use([
  LineChart,
  TitleComponent,
  TooltipComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  LegendComponent,
  ToolboxComponent,
  DataZoomComponent,
  LabelLayout,
  UniversalTransition,
  CanvasRenderer,
]);

function chartTheme() {
  const axis = {
    axisLine: { lineStyle: { color: token("rule-strong") } },
    axisTick: { lineStyle: { color: token("rule-strong") } },
    axisLabel: { color: token("ink-soft") },
    splitLine: { lineStyle: { color: token("rule") } },
  };
  const text = { color: token("ink-soft") };
  return {
    textStyle: { fontFamily: '"Archivo Variable", Arial, sans-serif' },
    title: { textStyle: { color: token("ink"), fontWeight: 800, fontSize: 20 } },
    legend: { textStyle: text, pageTextStyle: text, pageIconColor: token("accent") },
    tooltip: {
      backgroundColor: token("raised"),
      borderColor: token("rule-strong"),
      textStyle: { color: token("ink") },
    },
    toolbox: { iconStyle: { borderColor: token("ink-mute") } },
    dataZoom: {
      borderColor: token("rule"),
      textStyle: text,
      handleStyle: { color: token("fill"), borderColor: token("fill") },
      dataBackground: {
        lineStyle: { color: token("rule-strong") },
        areaStyle: { color: token("rule") },
      },
    },
    line: { symbolSize: 6, lineStyle: { width: 2.5 } },
    timeAxis: axis,
    valueAxis: axis,
    categoryAxis: axis,
  };
}

const charts = new Map();

function render(target, option) {
  echarts.getInstanceByDom(target)?.dispose();
  target.replaceChildren();
  echarts.init(target, chartTheme()).setOption(option, true);
}

export function embed(target, option) {
  const first = !charts.has(target);
  charts.set(target, option);
  if (first) {
    render(target, option);
    new ResizeObserver(() => echarts.getInstanceByDom(target)?.resize()).observe(
      target,
    );
  } else {
    // Later refreshes update in place so lines animate to their new values
    echarts.getInstanceByDom(target).setOption(option, true);
  }
}

window.addEventListener("attackpath:appearance", () => {
  charts.forEach((option, target) => render(target, option));
});
