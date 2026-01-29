import { app } from "/scripts/app.js";
import { Toast } from "./toast.js";

let selectedPointer;
let pointers = [];

const handlers = {
  FlowManager(node) {
    // set node color
    node.color = "#1b448f";

    node.StepsCombo = node.addWidget(
      "combo",
      "Step",
      "Refresh Steps List to start",
      (value) => {
        selectedPointer = pointers.find(
          (x) => x.index === parseInt(value.split(" ")[0]),
        );
      },
      {
        values: ["Refresh Steps List to Get Started"],
      },
    );

    node.addWidget("button", "🔄 Refresh Steps List", null, () => {
      // clear pointers list
      pointers = [];

      const _groups = app.graph._groups;
      const _nodes = app.graph._nodes;

      if (_groups.length <= 0) {
        Toast.error("To Use Flow-Manager you must create a group first");
        return;
      }

      Toast.info("Loading Steps... This operation may take couple of seconds");

      // locate all FlowStepPointer nodes
      for (const _node of _nodes) {
        if (_node.type === "FlowStepPointer") {
          // find index
          const index = _node.widgets.find((w) => w.name === "Step")?.value;

          // find step name
          const stepName = _node.widgets.find((w) => w.name === "Name")?.value;

          // NOTE: right now we take the last group which the node is inside of which makes
          // for unexpected behaviours in case of using nested groups and thus nested groups should be
          // avoided
          // TODO: Fix ths issue with nested groups somehow
          let group;

          // find the group
          for (const _group of _groups) {
            if (_group.isPointInside(_node._pos[0], _node._pos[1])) {
              group = _group;
            }
          }

          // if no group specified skip this pointer
          if (!group) {
            Toast.warn(
              `Flow-StepPointer '${index} - ${stepName}' was skipped because it's not inside any groups`,
            );
            continue;
          }

          const _pointer = {
            index: index,
            name: stepName,
            group: group,
          };

          pointers.push(_pointer);
        }
      }

      if (pointers.length <= 0) {
        Toast.error(
          "To use Flow-Manager you have to add at least one Flow-StepPointer.",
        );
        return;
      }

      const orderedPointers = pointers.sort((a, b) => a.index - b.index);
      // assign steps to combo
      const comboOpts = orderedPointers.map((p) => p.index + " - " + p.name);
      node.StepsCombo.options.values = comboOpts;
      node.StepsCombo.value = comboOpts[0];

      selectedPointer = orderedPointers[0];

      // refresh the node UI
      node.graphcanvas?.setDirtyCanvas(true, true);

      Toast.success("Successfully loaded steps");
    });

    node.addWidget("button", "▶️ Enable only this step", null, () => {
      // guard
      if (!selectedPointer) {
        Toast.error("No Step is Selected");
        return;
      }

      const nodes = app.graph._nodes;

      // bypass all nodes that belong to OTHER pointer groups
      for (const node of nodes) {
        let shouldBypass = false;

        for (const pointer of pointers) {
          // skip the selected group
          if (pointer.group === selectedPointer.group) continue;

          // if node is inside any other group → bypass
          if (pointer.group.isPointInside(node._pos[0], node._pos[1])) {
            shouldBypass = true;
            break;
          }
        }

        node.mode = shouldBypass ? 4 : 0; // 4 = bypass, 0 = normal
      }

      // redraw
      app.graph.setDirtyCanvas(true, true);
    });

    node.addWidget("button", "⏩ Enable untill this step", null, () => {
      if (!selectedPointer) {
        Toast.error("No Step is Selected");
        return;
      }

      const nodes = app.graph._nodes;

      for (const node of nodes) {
        let shouldBypass = false;

        for (const pointer of pointers) {
          // only affect steps AFTER the selected one
          if (pointer.index <= selectedPointer.index) continue;

          if (pointer.group.isPointInside(node._pos[0], node._pos[1])) {
            shouldBypass = true;
            break;
          }
        }

        node.mode = shouldBypass ? 4 : 0; // 4 = bypass, 0 = normal
      }

      app.graph.setDirtyCanvas(true, true);
    });

    node.addWidget("button", "♾️ Enable Everything", null, () => {
      const _nodes = app.graph._nodes;

      // ensure nodes inside groups are all active
      for (const _group of pointers.map((x) => x.group)) {
        for (const _node of _nodes) {
          if (_group.isPointInside(_node._pos[0], _node._pos[1])) {
            _node.mode = 0;
          }
        }
      }

      app.graph.setDirtyCanvas(true, true);
    });
  },
  FlowStepPointer(node) {
    // set node color
    node.color = "#1b448f";
  },
};

app.registerExtension({
  name: "comfy_flow_stage_controller",
  beforeRegisterNodeDef(nodeType, nodeData) {
    const handler = handlers[nodeData.name];
    if (!handler) return;

    const orig = nodeType.prototype.onNodeCreated;
    nodeType.prototype.onNodeCreated = function () {
      orig?.apply(this, arguments);

      handler(this);
    };
  },
});
