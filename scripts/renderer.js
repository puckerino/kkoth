/**
 * JSON Template Renderer
 * Compatible con Foroactivo
 */

function getValue(object, path) {

  if (
    path === undefined ||
    path === null ||
    path === "" ||
    path === "this"
  ) {
    return object;
  }

  return path
    .split(".")
    .reduce(
      (value, key) => value?.[key],
      object
    );

}

function getNodes(node, selector) {

  const nodes = [];

  if (
    node.nodeType === Node.ELEMENT_NODE &&
    node.matches(selector)
  ) {
    nodes.push(node);
  }

  if (
    typeof node.querySelectorAll ===
    "function"
  ) {
    nodes.push(
      ...node.querySelectorAll(selector)
    );
  }

  return nodes;

}

function processTextBindings(
  node,
  item
) {

  getNodes(
    node,
    "[data-text]"
  )
  .filter(
    element =>
      !element.hasAttribute(
        "data-rendered-loop"
      )
  )
  .forEach(element => {

    const value = getValue(
      item,
      element.dataset.text
    );

    element.textContent =
      value ??
      element.dataset.default ??
      "";

  });

}

function processAttributeBindings(
  node,
  item
) {

  getNodes(
    node,
    "*"
  )
  .filter(
    element =>
      !element.hasAttribute(
        "data-rendered-loop"
      )
  )
  .forEach(element => {

    [...element.attributes]
      .forEach(attribute => {

        if (
          !attribute.name.startsWith(
            "data-attr-"
          )
        ) {
          return;
        }

        const htmlAttribute =
          attribute.name.replace(
            "data-attr-",
            ""
          );

        const value =
          getValue(
            item,
            attribute.value
          );

        const defaultValue =
          element.getAttribute(
            `data-default-${htmlAttribute}`
          );

        const finalValue =
          value ??
          defaultValue;

        if (
          finalValue === undefined ||
          finalValue === null
        ) {
          return;
        }

        if (
          typeof finalValue ===
          "boolean"
        ) {

          if (finalValue) {

            element.setAttribute(
              htmlAttribute,
              ""
            );

          } else {

            element.removeAttribute(
              htmlAttribute
            );

          }

          return;

        }

        element.setAttribute(
          htmlAttribute,
          finalValue
        );

      });

  });

}

function processLoops(
  node,
  item
) {

  const loops =
    node.querySelectorAll(
      "[data-each]"
    );

  loops.forEach(container => {

    const collection =
      getValue(
        item,
        container.dataset.each
      );

    if (!Array.isArray(collection)) {
      return;
    }

    const templates =
      [...container.children]
      .filter(
        child =>
          child.tagName ===
          "TEMPLATE"
      );

    const template =
      templates.find(
        template =>
          !template.hasAttribute(
            "data-empty-template"
          )
      );

    const emptyTemplate =
      templates.find(
        template =>
          template.hasAttribute(
            "data-empty-template"
          )
      );

    if (!template) {
      return;
    }

    if (
      collection.length === 0
    ) {

      if (
        emptyTemplate
      ) {

        container.replaceChildren(
          emptyTemplate.content.cloneNode(
            true
          )
        );

      } else if (
        container.dataset.empty
      ) {

        const tag =
          container.dataset.emptyTag ||
          "div";

        const emptyNode =
          document.createElement(
            tag
          );

        emptyNode.textContent =
          container.dataset.empty;

        container.replaceChildren(
          emptyNode
        );

      } else {

        container.replaceChildren();

      }

      return;

    }

    const fragment =
      document.createDocumentFragment();

    collection.forEach(childItem => {

      const clone =
        template.content.cloneNode(
          true
        );

      bindNode(
        clone,
        childItem
      );

      if (
        typeof clone.querySelectorAll ===
        "function"
      ) {

        clone
          .querySelectorAll("*")
          .forEach(element => {

            element.setAttribute(
              "data-rendered-loop",
              ""
            );

          });

      }

      fragment.append(
        clone
      );

    });

    container.replaceChildren(
      fragment
    );

  });

}

function bindNode(
  node,
  item
) {

  processLoops(
    node,
    item
  );

  processTextBindings(
    node,
    item
  );

  processAttributeBindings(
    node,
    item
  );

}

function renderData({
  data,
  container,
  templateId
}) {

  const template =
    document.getElementById(
      templateId
    );

  if (
    !template ||
    !container
  ) {
    return;
  }

  const items =
    Array.isArray(data)
      ? data
      : [data];

  const fragment =
    document.createDocumentFragment();

  items.forEach(item => {

    const clone =
      template.content.cloneNode(
        true
      );

    bindNode(
      clone,
      item
    );

    fragment.append(
      clone
    );

  });

  container.replaceChildren(
    fragment
  );

}

async function renderFromJson({
  url,
  container,
  templateId
}) {

  try {

    const response =
      await fetch(url);

    if (!response.ok) {

      throw new Error(
        `Error ${response.status}`
      );

    }

    const data =
      await response.json();

    renderData({
      data,
      container,
      templateId
    });

  } catch (error) {

    console.error(error);

    if (container) {

      container.replaceChildren(
        document.createTextNode(
          "Error al cargar los datos."
        )
      );

    }

  }

}

window.renderData =
  renderData;

window.renderFromJson =
  renderFromJson;
