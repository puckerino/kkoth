
/**
* ------------------------------------------------------------------
* JSON Template Renderer
* ------------------------------------------------------------------
*
* Soporta:
*
* data-text
* data-default
*
* data-attr-*
* data-default-*
*
* data-each
* data-empty
* data-empty-tag
*
* template[data-empty-template]
*
* propiedades anidadas
* arrays simples
* arrays de objetos
* loops anidados
*
* sin innerHTML
*
* ------------------------------------------------------------------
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

return [

...(node.nodeType === 1 &&
node.matches(selector)
? [node]
: []),

...node.querySelectorAll(selector)

];

}

/**
* ---------------------------------------------------------
* Text bindings
* ---------------------------------------------------------
*/

function processTextBindings(
node,
item
) {

getNodes(
node,
"[data-text]"
).forEach(element => {

const value = getValue(
item,
element.dataset.text
);

element.textContent =
value ??
element.dataset.default ??
element.textContent;

});

}

/**
* ---------------------------------------------------------
* Attribute bindings
* ---------------------------------------------------------
*/

function processAttributeBindings(
node,
item
) {

getNodes(
node,
"*"
).forEach(element => {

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

/**
* ---------------------------------------------------------
* Loops
* ---------------------------------------------------------
*/

function processLoops(node, item) {

  const loops = [];

  node.childNodes.forEach(child => {

    if (
      child.nodeType === 1 &&
      child.hasAttribute("data-each")
    ) {

      loops.push(child);

    }

    if (
      child.nodeType === 1 &&
      !child.hasAttribute("data-each")
    ) {

      loops.push(
        ...child.querySelectorAll(
          ":scope > [data-each]"
        )
      );

    }

  });

loops.forEach(container => {

const collection =
getValue(
item,
container.dataset.each
);

if (
!Array.isArray(collection)
) {
return;
}

const templates =
[...container.children]
.filter(child =>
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

/**
* Empty state
*/

if (
collection.length === 0
) {

if (emptyTemplate) {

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

/**
* Normal render
*/

const fragment =
document.createDocumentFragment();

collection.forEach(
childItem => {

const clone =
template.content.cloneNode(
true
);

bindNode(
clone,
childItem
);

fragment.append(
clone
);

}
);

container.replaceChildren(
fragment
);

});

}

/**
* ---------------------------------------------------------
* Main binder
* ---------------------------------------------------------
*/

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

/**
* ---------------------------------------------------------
* Render existing data
* ---------------------------------------------------------
*/

function renderData({
data,
container,
templateId
}) {

const template =
document.getElementById(
templateId
);

if (!template) {

console.error(
`Template "${templateId}" no encontrado`
);

return;

}

if (!container) {

console.error(
"Contenedor no encontrado"
);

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

/**
* ---------------------------------------------------------
* Render JSON remoto
* ---------------------------------------------------------
*/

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

console.error(
"Error al cargar JSON:",
error
);

if (container) {

container.replaceChildren(
document.createTextNode(
"Error al cargar los datos."
)
);

}

}

}


