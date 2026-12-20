// Fausth engine (TypeScript, spec harness/0.7.8) bundled for the Claude Code host. Built by build.mjs; do not edit.
var __getOwnPropNames = Object.getOwnPropertyNames;
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};

// ../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js
var require_ucs2length = __commonJS({
  "../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    function ucs2length2(str) {
      const len = str.length;
      let length = 0;
      let pos = 0;
      let value;
      while (pos < len) {
        length++;
        value = str.charCodeAt(pos++);
        if (value >= 55296 && value <= 56319 && pos < len) {
          value = str.charCodeAt(pos);
          if ((value & 64512) === 56320)
            pos++;
        }
      }
      return length;
    }
    exports.default = ucs2length2;
    ucs2length2.code = 'require("ajv/dist/runtime/ucs2length").default';
  }
});

// ../../node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js
var require_fast_deep_equal = __commonJS({
  "../../node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js"(exports, module) {
    "use strict";
    module.exports = function equal(a, b) {
      if (a === b) return true;
      if (a && b && typeof a == "object" && typeof b == "object") {
        if (a.constructor !== b.constructor) return false;
        var length, i, keys;
        if (Array.isArray(a)) {
          length = a.length;
          if (length != b.length) return false;
          for (i = length; i-- !== 0; )
            if (!equal(a[i], b[i])) return false;
          return true;
        }
        if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
        if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
        if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
        keys = Object.keys(a);
        length = keys.length;
        if (length !== Object.keys(b).length) return false;
        for (i = length; i-- !== 0; )
          if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
        for (i = length; i-- !== 0; ) {
          var key2 = keys[i];
          if (!equal(a[key2], b[key2])) return false;
        }
        return true;
      }
      return a !== a && b !== b;
    };
  }
});

// ../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js
var require_equal = __commonJS({
  "../../node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js"(exports) {
    "use strict";
    Object.defineProperty(exports, "__esModule", { value: true });
    var equal = require_fast_deep_equal();
    equal.code = 'require("ajv/dist/runtime/equal").default';
    exports.default = equal;
  }
});

// ../../node_modules/.pnpm/@cfworker+json-schema@4.1.9/node_modules/@cfworker/json-schema/dist/esm/deep-compare-strict.js
function deepCompareStrict(a, b) {
  const typeofa = typeof a;
  if (typeofa !== typeof b) {
    return false;
  }
  const aIsArray = Array.isArray(a);
  const bIsArray = Array.isArray(b);
  if (aIsArray !== bIsArray) {
    return false;
  }
  if (aIsArray) {
    const length = a.length;
    if (length !== b.length) {
      return false;
    }
    for (let i = 0; i < length; i++) {
      if (!deepCompareStrict(a[i], b[i])) {
        return false;
      }
    }
    return true;
  }
  if (typeofa === "object") {
    if (!a || !b) {
      return a === b;
    }
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    const length = aKeys.length;
    if (length !== bKeys.length) {
      return false;
    }
    for (const k of aKeys) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) {
        return false;
      }
      if (!deepCompareStrict(a[k], b[k])) {
        return false;
      }
    }
    return true;
  }
  return a === b;
}

// ../../node_modules/.pnpm/@cfworker+json-schema@4.1.9/node_modules/@cfworker/json-schema/dist/esm/pointer.js
function encodePointer(p) {
  return encodeURI(escapePointer(p)).replace(/#/g, "%23");
}
function escapePointer(p) {
  return p.replace(/~/g, "~0").replace(/\//g, "~1");
}

// ../../node_modules/.pnpm/@cfworker+json-schema@4.1.9/node_modules/@cfworker/json-schema/dist/esm/dereference.js
var uriFragmentCharacter = /^[A-Za-z0-9._~!$&'()*+,;=:@/?-]$/;
var uriPercentEncoding = /^%[0-9A-Fa-f]{2}$/;
var uriUnreservedCharacter = /^[A-Za-z0-9._~-]$/;
function normalizeURIFragment(fragment) {
  let normalized = "";
  for (let index = 0; index < fragment.length; ) {
    const character = fragment[index];
    const encoded = fragment.slice(index, index + 3);
    if (character === "%" && uriPercentEncoding.test(encoded)) {
      const decoded = String.fromCharCode(parseInt(encoded.slice(1), 16));
      normalized += uriUnreservedCharacter.test(decoded) ? decoded : encoded.toUpperCase();
      index += 3;
      continue;
    }
    const codePoint = String.fromCodePoint(fragment.codePointAt(index));
    normalized += uriFragmentCharacter.test(codePoint) ? codePoint : encodeURIComponent(codePoint);
    index += codePoint.length;
  }
  return normalized;
}
function resolveURI(reference, baseURI) {
  const url = new URL(reference, baseURI.href);
  url.hash = url.hash ? normalizeURIFragment(url.hash.slice(1)) : "";
  return url;
}
var schemaArrayKeyword = {
  prefixItems: true,
  items: true,
  allOf: true,
  anyOf: true,
  oneOf: true
};
var schemaMapKeyword = {
  $defs: true,
  definitions: true,
  properties: true,
  patternProperties: true,
  dependentSchemas: true
};
var ignoredKeyword = {
  id: true,
  $id: true,
  $ref: true,
  $schema: true,
  $anchor: true,
  $vocabulary: true,
  $comment: true,
  default: true,
  enum: true,
  const: true,
  required: true,
  dependentRequired: true,
  type: true,
  maximum: true,
  minimum: true,
  exclusiveMaximum: true,
  exclusiveMinimum: true,
  multipleOf: true,
  maxLength: true,
  minLength: true,
  pattern: true,
  format: true,
  maxItems: true,
  minItems: true,
  uniqueItems: true,
  maxProperties: true,
  minProperties: true
};
var initialBaseURI = typeof self !== "undefined" && self.location && self.location.origin !== "null" ? new URL(self.location.origin + self.location.pathname + location.search) : new URL("https://github.com/cfworker");
function dereference(schema4, lookup = /* @__PURE__ */ Object.create(null), baseURI = initialBaseURI, basePointer = "", registerIdentifiers = true) {
  if (schema4 && typeof schema4 === "object" && !Array.isArray(schema4)) {
    const id = schema4.$id || schema4["id"];
    if (id && registerIdentifiers) {
      const url = resolveURI(id, baseURI);
      if (url.hash.length > 1) {
        lookup[url.href] = schema4;
      } else {
        url.hash = "";
        if (basePointer === "") {
          baseURI = url;
        } else {
          dereference(schema4, lookup, baseURI);
          registerIdentifiers = false;
        }
      }
    }
  } else if (schema4 !== true && schema4 !== false) {
    return lookup;
  }
  const schemaURI = baseURI.href + (basePointer ? "#" + basePointer : "");
  if (lookup[schemaURI] !== void 0 && lookup[schemaURI] !== schema4) {
    throw new Error(`Duplicate schema URI "${schemaURI}".`);
  }
  lookup[schemaURI] = schema4;
  if (schema4 === true || schema4 === false) {
    return lookup;
  }
  if (schema4.__absolute_uri__ === void 0) {
    Object.defineProperty(schema4, "__absolute_uri__", {
      enumerable: false,
      value: schemaURI
    });
  }
  if (schema4.$ref && schema4.__absolute_ref__ === void 0) {
    const url = resolveURI(schema4.$ref, baseURI);
    Object.defineProperty(schema4, "__absolute_ref__", {
      enumerable: false,
      value: url.href
    });
  }
  if (schema4.$recursiveRef && schema4.__absolute_recursive_ref__ === void 0) {
    const url = resolveURI(schema4.$recursiveRef, baseURI);
    Object.defineProperty(schema4, "__absolute_recursive_ref__", {
      enumerable: false,
      value: url.href
    });
  }
  if (schema4.$anchor && registerIdentifiers) {
    const url = resolveURI("#" + schema4.$anchor, baseURI);
    lookup[url.href] = schema4;
  }
  for (let key2 in schema4) {
    if (ignoredKeyword[key2]) {
      continue;
    }
    const keyBase = `${basePointer}/${encodePointer(key2)}`;
    const subSchema = schema4[key2];
    if (Array.isArray(subSchema)) {
      if (schemaArrayKeyword[key2]) {
        const length = subSchema.length;
        for (let i = 0; i < length; i++) {
          dereference(subSchema[i], lookup, baseURI, `${keyBase}/${i}`, registerIdentifiers);
        }
      }
    } else if (schemaMapKeyword[key2]) {
      for (let subKey in subSchema) {
        dereference(subSchema[subKey], lookup, baseURI, `${keyBase}/${encodePointer(subKey)}`, registerIdentifiers);
      }
    } else {
      dereference(subSchema, lookup, baseURI, keyBase, registerIdentifiers);
    }
  }
  return lookup;
}

// ../../node_modules/.pnpm/@cfworker+json-schema@4.1.9/node_modules/@cfworker/json-schema/dist/esm/format.js
var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
var TIME = /^(\d\d):(\d\d):(\d\d)(\.\d+)?(z|([+-])(\d\d):(\d\d))?$/i;
var HOSTNAME = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*$/i;
var URIREF = /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
var URITEMPLATE = /^(?:(?:[^\x00-\x20\x7f"<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?:\.(?:[a-z0-9_]|%[0-9a-f]{2})+)*(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?:\.(?:[a-z0-9_]|%[0-9a-f]{2})+)*(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i;
var URL_ = /^(?:(?:https?|ftp):\/\/)(?:\S+(?::\S*)?@)?(?:(?!10(?:\.\d{1,3}){3})(?!127(?:\.\d{1,3}){3})(?!169\.254(?:\.\d{1,3}){2})(?!192\.168(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z\u{00a1}-\u{ffff}0-9]+-?)*[a-z\u{00a1}-\u{ffff}0-9]+)(?:\.(?:[a-z\u{00a1}-\u{ffff}0-9]+-?)*[a-z\u{00a1}-\u{ffff}0-9]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu;
var UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
var JSON_POINTER = /^(?:\/(?:[^~/]|~0|~1)*)*$/;
var JSON_POINTER_URI_FRAGMENT = /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i;
var RELATIVE_JSON_POINTER = /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/;
var EMAIL_ADDRESS = /^("(?:[\x20-\x21\x23-\x5b\x5d-\x7e]|\\[\x20-\x7e])*"|[a-z0-9.!#$%&'*+/=?^_`{|}~-]+)@(.+)$/i;
var EMAIL = (input) => {
  const matches2 = input.match(EMAIL_ADDRESS);
  if (!matches2)
    return false;
  const name = matches2[1];
  const host = matches2[2];
  if (!name || !host || name.length > 64 || host.length > 253)
    return false;
  if (name[0] !== '"' && (name[0] === "." || name.endsWith(".") || name.includes(".."))) {
    return false;
  }
  if (host.startsWith("[") && host.endsWith("]")) {
    const address = host.slice(1, -1);
    if (/^ipv6:/i.test(address))
      return IPV6.test(address.slice(5));
    return IPV4.test(address);
  }
  return HOSTNAME.test(host);
};
var IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)$/;
var IPV6 = /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i;
var DURATION = (input) => /^P(?:\d+W|(?:(?:\d+Y(?:\d+M(?:\d+D)?)?|\d+M(?:\d+D)?|\d+D)(?:T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S))?|T(?:\d+H(?:\d+M(?:\d+S)?)?|\d+M(?:\d+S)?|\d+S)))$/.test(input);
function bind(r) {
  return r.test.bind(r);
}
var format = {
  date,
  time: time.bind(void 0, true),
  "date-time": date_time,
  duration: DURATION,
  uri,
  "uri-reference": bind(URIREF),
  "uri-template": bind(URITEMPLATE),
  url: bind(URL_),
  email: EMAIL,
  hostname: bind(HOSTNAME),
  ipv4: bind(IPV4),
  ipv6: bind(IPV6),
  regex,
  uuid: bind(UUID),
  "json-pointer": bind(JSON_POINTER),
  "json-pointer-uri-fragment": bind(JSON_POINTER_URI_FRAGMENT),
  "relative-json-pointer": bind(RELATIVE_JSON_POINTER)
};
function isLeapYear(year) {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}
function date(str) {
  const matches2 = str.match(DATE);
  if (!matches2)
    return false;
  const yearPart = matches2[1];
  const monthPart = matches2[2];
  const dayPart = matches2[3];
  if (!yearPart || !monthPart || !dayPart)
    return false;
  const year = +yearPart;
  const month = +monthPart;
  const day = +dayPart;
  const maxDay = month == 2 && isLeapYear(year) ? 29 : DAYS[month];
  return month >= 1 && month <= 12 && day >= 1 && maxDay !== void 0 && day <= maxDay;
}
function time(full, str) {
  const matches2 = str.match(TIME);
  if (!matches2)
    return false;
  const hourPart = matches2[1];
  const minutePart = matches2[2];
  const secondPart = matches2[3];
  if (!hourPart || !minutePart || !secondPart)
    return false;
  const hour = +hourPart;
  const minute = +minutePart;
  const second = +secondPart;
  const timeZone = matches2[5];
  const offsetSign = matches2[6];
  const offsetHour = +(matches2[7] ?? 0);
  const offsetMinute = +(matches2[8] ?? 0);
  if (hour > 23 || minute > 59 || second > 60 || offsetHour > 23 || offsetMinute > 59 || full && timeZone === void 0) {
    return false;
  }
  if (second < 60)
    return true;
  const offsetDirection = offsetSign === "+" ? 1 : offsetSign === "-" ? -1 : 0;
  const utcMinute = (hour * 60 + minute - offsetDirection * (offsetHour * 60 + offsetMinute) + 24 * 60) % (24 * 60);
  return utcMinute === 23 * 60 + 59;
}
var DATE_TIME_SEPARATOR = /t|\s/i;
function date_time(str) {
  const [datePart, timePart, extra] = str.split(DATE_TIME_SEPARATOR);
  return datePart !== void 0 && timePart !== void 0 && extra === void 0 && date(datePart) && time(true, timePart);
}
var NOT_URI_FRAGMENT = /\/|:/;
var URI_PATTERN = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
function uri(str) {
  return NOT_URI_FRAGMENT.test(str) && URI_PATTERN.test(str);
}
var Z_ANCHOR = /[^\\]\\Z/;
function regex(str) {
  if (Z_ANCHOR.test(str))
    return false;
  try {
    new RegExp(str, "u");
    return true;
  } catch (e) {
    return false;
  }
}

// ../../node_modules/.pnpm/@cfworker+json-schema@4.1.9/node_modules/@cfworker/json-schema/dist/esm/ucs2-length.js
function ucs2length(s) {
  let result = 0;
  let length = s.length;
  let index = 0;
  let charCode;
  while (index < length) {
    result++;
    charCode = s.charCodeAt(index++);
    if (charCode >= 55296 && charCode <= 56319 && index < length) {
      charCode = s.charCodeAt(index);
      if ((charCode & 64512) == 56320) {
        index++;
      }
    }
  }
  return result;
}

// ../../node_modules/.pnpm/@cfworker+json-schema@4.1.9/node_modules/@cfworker/json-schema/dist/esm/validate.js
function hasOwnProperty(instance, key2) {
  return Object.prototype.hasOwnProperty.call(instance, key2);
}
function decimalInteger(value) {
  const coefficientAndExponent = Math.abs(value).toString().split("e");
  const coefficient = coefficientAndExponent[0];
  const exponent = coefficientAndExponent[1] ?? "0";
  const point = coefficient.indexOf(".");
  const fractionLength = point === -1 ? 0 : coefficient.length - point - 1;
  return [
    BigInt(coefficient.replace(".", "")),
    Number(exponent) - fractionLength
  ];
}
function isMultipleOf(instance, divisor) {
  if (!Number.isFinite(instance) || !Number.isFinite(divisor) || divisor <= 0) {
    return false;
  }
  const [instanceCoefficient, instanceExponent] = decimalInteger(instance);
  const [divisorCoefficient, divisorExponent] = decimalInteger(divisor);
  const exponentDifference = instanceExponent - divisorExponent;
  if (exponentDifference >= 0) {
    return instanceCoefficient * 10n ** BigInt(exponentDifference) % divisorCoefficient === 0n;
  }
  return instanceCoefficient % (divisorCoefficient * 10n ** BigInt(-exponentDifference)) === 0n;
}
function validate(instance, schema4, draft = "2019-09", lookup = dereference(schema4), shortCircuit = true, recursiveAnchor = null, instanceLocation = "#", schemaLocation = "#", evaluated = /* @__PURE__ */ Object.create(null)) {
  if (schema4 === true) {
    return { valid: true, errors: [] };
  }
  if (schema4 === false) {
    return {
      valid: false,
      errors: [
        {
          instanceLocation,
          keyword: "false",
          keywordLocation: instanceLocation,
          error: "False boolean schema."
        }
      ]
    };
  }
  const rawInstanceType = typeof instance;
  let instanceType;
  switch (rawInstanceType) {
    case "boolean":
    case "number":
    case "string":
      instanceType = rawInstanceType;
      break;
    case "object":
      if (instance === null) {
        instanceType = "null";
      } else if (Array.isArray(instance)) {
        instanceType = "array";
      } else {
        instanceType = "object";
      }
      break;
    default:
      throw new Error(`Instances of "${rawInstanceType}" type are not supported.`);
  }
  const { $ref, $recursiveRef, $recursiveAnchor, type: $type, const: $const, enum: $enum, required: $required, not: $not, anyOf: $anyOf, allOf: $allOf, oneOf: $oneOf, if: $if, then: $then, else: $else, format: $format, properties: $properties, patternProperties: $patternProperties, additionalProperties: $additionalProperties, unevaluatedProperties: $unevaluatedProperties, minProperties: $minProperties, maxProperties: $maxProperties, propertyNames: $propertyNames, dependentRequired: $dependentRequired, dependentSchemas: $dependentSchemas, dependencies: $dependencies, prefixItems: $prefixItems, items: $items, additionalItems: $additionalItems, unevaluatedItems: $unevaluatedItems, contains: $contains, minContains: $minContains, maxContains: $maxContains, minItems: $minItems, maxItems: $maxItems, uniqueItems: $uniqueItems, minimum: $minimum, maximum: $maximum, exclusiveMinimum: $exclusiveMinimum, exclusiveMaximum: $exclusiveMaximum, multipleOf: $multipleOf, minLength: $minLength, maxLength: $maxLength, pattern: $pattern, __absolute_ref__, __absolute_recursive_ref__ } = schema4;
  const errors = [];
  if ($recursiveAnchor === true && recursiveAnchor === null) {
    recursiveAnchor = schema4;
  }
  if ($recursiveRef === "#") {
    const refSchema = recursiveAnchor === null ? lookup[__absolute_recursive_ref__] : recursiveAnchor;
    const keywordLocation = `${schemaLocation}/$recursiveRef`;
    const result = validate(instance, recursiveAnchor === null ? schema4 : recursiveAnchor, draft, lookup, shortCircuit, refSchema, instanceLocation, keywordLocation, evaluated);
    if (!result.valid) {
      errors.push({
        instanceLocation,
        keyword: "$recursiveRef",
        keywordLocation,
        error: "A subschema had errors."
      }, ...result.errors);
    }
  }
  if ($ref !== void 0) {
    const uri2 = __absolute_ref__ || $ref;
    const refSchema = lookup[uri2];
    if (refSchema === void 0) {
      let message = `Unresolved $ref "${$ref}".`;
      if (__absolute_ref__ && __absolute_ref__ !== $ref) {
        message += `  Absolute URI "${__absolute_ref__}".`;
      }
      message += `
Known schemas:
- ${Object.keys(lookup).join("\n- ")}`;
      throw new Error(message);
    }
    const keywordLocation = `${schemaLocation}/$ref`;
    const result = validate(instance, refSchema, draft, lookup, shortCircuit, recursiveAnchor, instanceLocation, keywordLocation, evaluated);
    if (!result.valid) {
      errors.push({
        instanceLocation,
        keyword: "$ref",
        keywordLocation,
        error: "A subschema had errors."
      }, ...result.errors);
    }
    if (draft === "4" || draft === "7") {
      return { valid: errors.length === 0, errors };
    }
  }
  if (Array.isArray($type)) {
    let length = $type.length;
    let valid = false;
    for (let i = 0; i < length; i++) {
      if (instanceType === $type[i] || $type[i] === "integer" && instanceType === "number" && instance % 1 === 0 && instance === instance) {
        valid = true;
        break;
      }
    }
    if (!valid) {
      errors.push({
        instanceLocation,
        keyword: "type",
        keywordLocation: `${schemaLocation}/type`,
        error: `Instance type "${instanceType}" is invalid. Expected "${$type.join('", "')}".`
      });
    }
  } else if ($type === "integer") {
    if (instanceType !== "number" || instance % 1 || instance !== instance) {
      errors.push({
        instanceLocation,
        keyword: "type",
        keywordLocation: `${schemaLocation}/type`,
        error: `Instance type "${instanceType}" is invalid. Expected "${$type}".`
      });
    }
  } else if ($type !== void 0 && instanceType !== $type) {
    errors.push({
      instanceLocation,
      keyword: "type",
      keywordLocation: `${schemaLocation}/type`,
      error: `Instance type "${instanceType}" is invalid. Expected "${$type}".`
    });
  }
  if ($const !== void 0) {
    if (instanceType === "object" || instanceType === "array") {
      if (!deepCompareStrict(instance, $const)) {
        errors.push({
          instanceLocation,
          keyword: "const",
          keywordLocation: `${schemaLocation}/const`,
          error: `Instance does not match ${JSON.stringify($const)}.`
        });
      }
    } else if (instance !== $const) {
      errors.push({
        instanceLocation,
        keyword: "const",
        keywordLocation: `${schemaLocation}/const`,
        error: `Instance does not match ${JSON.stringify($const)}.`
      });
    }
  }
  if ($enum !== void 0) {
    if (instanceType === "object" || instanceType === "array") {
      if (!$enum.some((value) => deepCompareStrict(instance, value))) {
        errors.push({
          instanceLocation,
          keyword: "enum",
          keywordLocation: `${schemaLocation}/enum`,
          error: `Instance does not match any of ${JSON.stringify($enum)}.`
        });
      }
    } else if (!$enum.some((value) => instance === value)) {
      errors.push({
        instanceLocation,
        keyword: "enum",
        keywordLocation: `${schemaLocation}/enum`,
        error: `Instance does not match any of ${JSON.stringify($enum)}.`
      });
    }
  }
  if ($not !== void 0) {
    const keywordLocation = `${schemaLocation}/not`;
    const result = validate(instance, $not, draft, lookup, shortCircuit, recursiveAnchor, instanceLocation, keywordLocation);
    if (result.valid) {
      errors.push({
        instanceLocation,
        keyword: "not",
        keywordLocation,
        error: 'Instance matched "not" schema.'
      });
    }
  }
  let subEvaluateds = [];
  if ($anyOf !== void 0) {
    const keywordLocation = `${schemaLocation}/anyOf`;
    const errorsLength = errors.length;
    let anyValid = false;
    for (const [i, subSchema] of $anyOf.entries()) {
      const subEvaluated = /* @__PURE__ */ Object.create(null);
      const result = validate(instance, subSchema, draft, lookup, shortCircuit, $recursiveAnchor === true ? recursiveAnchor : null, instanceLocation, `${keywordLocation}/${i}`, subEvaluated);
      errors.push(...result.errors);
      anyValid = anyValid || result.valid;
      if (result.valid) {
        subEvaluateds.push(subEvaluated);
      }
    }
    if (anyValid) {
      errors.length = errorsLength;
    } else {
      errors.splice(errorsLength, 0, {
        instanceLocation,
        keyword: "anyOf",
        keywordLocation,
        error: "Instance does not match any subschemas."
      });
    }
  }
  if ($allOf !== void 0) {
    const keywordLocation = `${schemaLocation}/allOf`;
    const errorsLength = errors.length;
    let allValid = true;
    for (const [i, subSchema] of $allOf.entries()) {
      const subEvaluated = /* @__PURE__ */ Object.create(null);
      const result = validate(instance, subSchema, draft, lookup, shortCircuit, $recursiveAnchor === true ? recursiveAnchor : null, instanceLocation, `${keywordLocation}/${i}`, subEvaluated);
      errors.push(...result.errors);
      allValid = allValid && result.valid;
      if (result.valid) {
        subEvaluateds.push(subEvaluated);
      }
    }
    if (allValid) {
      errors.length = errorsLength;
    } else {
      errors.splice(errorsLength, 0, {
        instanceLocation,
        keyword: "allOf",
        keywordLocation,
        error: `Instance does not match every subschema.`
      });
    }
  }
  if ($oneOf !== void 0) {
    const keywordLocation = `${schemaLocation}/oneOf`;
    const errorsLength = errors.length;
    const matches2 = $oneOf.filter((subSchema, i) => {
      const subEvaluated = /* @__PURE__ */ Object.create(null);
      const result = validate(instance, subSchema, draft, lookup, shortCircuit, $recursiveAnchor === true ? recursiveAnchor : null, instanceLocation, `${keywordLocation}/${i}`, subEvaluated);
      errors.push(...result.errors);
      if (result.valid) {
        subEvaluateds.push(subEvaluated);
      }
      return result.valid;
    }).length;
    if (matches2 === 1) {
      errors.length = errorsLength;
    } else {
      errors.splice(errorsLength, 0, {
        instanceLocation,
        keyword: "oneOf",
        keywordLocation,
        error: `Instance does not match exactly one subschema (${matches2} matches).`
      });
    }
  }
  if (instanceType === "object" || instanceType === "array") {
    Object.assign(evaluated, ...subEvaluateds);
  }
  if ($if !== void 0) {
    const keywordLocation = `${schemaLocation}/if`;
    const ifEvaluated = /* @__PURE__ */ Object.create(null);
    const conditionResult = validate(instance, $if, draft, lookup, shortCircuit, recursiveAnchor, instanceLocation, keywordLocation, ifEvaluated).valid;
    if (conditionResult) {
      Object.assign(evaluated, ifEvaluated);
      if ($then !== void 0) {
        const thenEvaluated = /* @__PURE__ */ Object.create(null);
        const thenResult = validate(instance, $then, draft, lookup, shortCircuit, recursiveAnchor, instanceLocation, `${schemaLocation}/then`, thenEvaluated);
        if (thenResult.valid) {
          Object.assign(evaluated, thenEvaluated);
        } else {
          errors.push({
            instanceLocation,
            keyword: "if",
            keywordLocation,
            error: `Instance does not match "then" schema.`
          }, ...thenResult.errors);
        }
      }
    } else if ($else !== void 0) {
      const elseEvaluated = /* @__PURE__ */ Object.create(null);
      const elseResult = validate(instance, $else, draft, lookup, shortCircuit, recursiveAnchor, instanceLocation, `${schemaLocation}/else`, elseEvaluated);
      if (elseResult.valid) {
        Object.assign(evaluated, elseEvaluated);
      } else {
        errors.push({
          instanceLocation,
          keyword: "if",
          keywordLocation,
          error: `Instance does not match "else" schema.`
        }, ...elseResult.errors);
      }
    }
  }
  if (instanceType === "object") {
    if ($required !== void 0) {
      for (const key2 of $required) {
        if (!hasOwnProperty(instance, key2)) {
          errors.push({
            instanceLocation,
            keyword: "required",
            keywordLocation: `${schemaLocation}/required`,
            error: `Instance does not have required property "${key2}".`
          });
        }
      }
    }
    const keys = Object.keys(instance);
    if ($minProperties !== void 0 && keys.length < $minProperties) {
      errors.push({
        instanceLocation,
        keyword: "minProperties",
        keywordLocation: `${schemaLocation}/minProperties`,
        error: `Instance does not have at least ${$minProperties} properties.`
      });
    }
    if ($maxProperties !== void 0 && keys.length > $maxProperties) {
      errors.push({
        instanceLocation,
        keyword: "maxProperties",
        keywordLocation: `${schemaLocation}/maxProperties`,
        error: `Instance does not have at least ${$maxProperties} properties.`
      });
    }
    if ($propertyNames !== void 0) {
      const keywordLocation = `${schemaLocation}/propertyNames`;
      for (const key2 in instance) {
        const subInstancePointer = `${instanceLocation}/${encodePointer(key2)}`;
        const result = validate(key2, $propertyNames, draft, lookup, shortCircuit, recursiveAnchor, subInstancePointer, keywordLocation);
        if (!result.valid) {
          errors.push({
            instanceLocation,
            keyword: "propertyNames",
            keywordLocation,
            error: `Property name "${key2}" does not match schema.`
          }, ...result.errors);
        }
      }
    }
    if ($dependentRequired !== void 0) {
      const keywordLocation = `${schemaLocation}/dependantRequired`;
      for (const key2 in $dependentRequired) {
        if (hasOwnProperty(instance, key2)) {
          const required = $dependentRequired[key2];
          for (const dependantKey of required) {
            if (!hasOwnProperty(instance, dependantKey)) {
              errors.push({
                instanceLocation,
                keyword: "dependentRequired",
                keywordLocation,
                error: `Instance has "${key2}" but does not have "${dependantKey}".`
              });
            }
          }
        }
      }
    }
    if ($dependentSchemas !== void 0) {
      for (const [key2, dependentSchema] of Object.entries($dependentSchemas)) {
        const keywordLocation = `${schemaLocation}/dependentSchemas`;
        if (hasOwnProperty(instance, key2)) {
          const dependentEvaluated = /* @__PURE__ */ Object.create(null);
          const result = validate(instance, dependentSchema, draft, lookup, shortCircuit, recursiveAnchor, instanceLocation, `${keywordLocation}/${encodePointer(key2)}`, dependentEvaluated);
          if (result.valid) {
            Object.assign(evaluated, dependentEvaluated);
          } else {
            errors.push({
              instanceLocation,
              keyword: "dependentSchemas",
              keywordLocation,
              error: `Instance has "${key2}" but does not match dependant schema.`
            }, ...result.errors);
          }
        }
      }
    }
    if ($dependencies !== void 0) {
      const keywordLocation = `${schemaLocation}/dependencies`;
      for (const key2 in $dependencies) {
        if (hasOwnProperty(instance, key2)) {
          const propsOrSchema = $dependencies[key2];
          if (Array.isArray(propsOrSchema)) {
            for (const dependantKey of propsOrSchema) {
              if (!hasOwnProperty(instance, dependantKey)) {
                errors.push({
                  instanceLocation,
                  keyword: "dependencies",
                  keywordLocation,
                  error: `Instance has "${key2}" but does not have "${dependantKey}".`
                });
              }
            }
          } else {
            const result = validate(instance, propsOrSchema, draft, lookup, shortCircuit, recursiveAnchor, instanceLocation, `${keywordLocation}/${encodePointer(key2)}`);
            if (!result.valid) {
              errors.push({
                instanceLocation,
                keyword: "dependencies",
                keywordLocation,
                error: `Instance has "${key2}" but does not match dependant schema.`
              }, ...result.errors);
            }
          }
        }
      }
    }
    const thisEvaluated = /* @__PURE__ */ Object.create(null);
    let stop = false;
    if ($properties !== void 0) {
      const keywordLocation = `${schemaLocation}/properties`;
      for (const [key2, propertySchema] of Object.entries($properties)) {
        if (!hasOwnProperty(instance, key2)) {
          continue;
        }
        const subInstancePointer = `${instanceLocation}/${encodePointer(key2)}`;
        const result = validate(instance[key2], propertySchema, draft, lookup, shortCircuit, recursiveAnchor, subInstancePointer, `${keywordLocation}/${encodePointer(key2)}`);
        thisEvaluated[key2] = true;
        if (result.valid) {
          evaluated[key2] = true;
        } else {
          stop = shortCircuit;
          errors.push({
            instanceLocation,
            keyword: "properties",
            keywordLocation,
            error: `Property "${key2}" does not match schema.`
          }, ...result.errors);
          if (stop)
            break;
        }
      }
    }
    if (!stop && $patternProperties !== void 0) {
      const keywordLocation = `${schemaLocation}/patternProperties`;
      for (const [pattern, subSchema] of Object.entries($patternProperties)) {
        const regex2 = new RegExp(pattern, "u");
        for (const key2 in instance) {
          if (!regex2.test(key2)) {
            continue;
          }
          const subInstancePointer = `${instanceLocation}/${encodePointer(key2)}`;
          const result = validate(instance[key2], subSchema, draft, lookup, shortCircuit, recursiveAnchor, subInstancePointer, `${keywordLocation}/${encodePointer(pattern)}`);
          thisEvaluated[key2] = true;
          if (result.valid) {
            evaluated[key2] = true;
          } else {
            stop = shortCircuit;
            errors.push({
              instanceLocation,
              keyword: "patternProperties",
              keywordLocation,
              error: `Property "${key2}" matches pattern "${pattern}" but does not match associated schema.`
            }, ...result.errors);
          }
        }
      }
    }
    if (!stop && $additionalProperties !== void 0) {
      const keywordLocation = `${schemaLocation}/additionalProperties`;
      for (const key2 in instance) {
        if (thisEvaluated[key2]) {
          continue;
        }
        const subInstancePointer = `${instanceLocation}/${encodePointer(key2)}`;
        const result = validate(instance[key2], $additionalProperties, draft, lookup, shortCircuit, recursiveAnchor, subInstancePointer, keywordLocation);
        if (result.valid) {
          evaluated[key2] = true;
        } else {
          stop = shortCircuit;
          errors.push({
            instanceLocation,
            keyword: "additionalProperties",
            keywordLocation,
            error: `Property "${key2}" does not match additional properties schema.`
          }, ...result.errors);
        }
      }
    } else if (!stop && $unevaluatedProperties !== void 0) {
      const keywordLocation = `${schemaLocation}/unevaluatedProperties`;
      for (const key2 in instance) {
        if (!evaluated[key2]) {
          const subInstancePointer = `${instanceLocation}/${encodePointer(key2)}`;
          const result = validate(instance[key2], $unevaluatedProperties, draft, lookup, shortCircuit, recursiveAnchor, subInstancePointer, keywordLocation);
          if (result.valid) {
            evaluated[key2] = true;
          } else {
            errors.push({
              instanceLocation,
              keyword: "unevaluatedProperties",
              keywordLocation,
              error: `Property "${key2}" does not match unevaluated properties schema.`
            }, ...result.errors);
          }
        }
      }
    }
  } else if (instanceType === "array") {
    if ($maxItems !== void 0 && instance.length > $maxItems) {
      errors.push({
        instanceLocation,
        keyword: "maxItems",
        keywordLocation: `${schemaLocation}/maxItems`,
        error: `Array has too many items (${instance.length} > ${$maxItems}).`
      });
    }
    if ($minItems !== void 0 && instance.length < $minItems) {
      errors.push({
        instanceLocation,
        keyword: "minItems",
        keywordLocation: `${schemaLocation}/minItems`,
        error: `Array has too few items (${instance.length} < ${$minItems}).`
      });
    }
    const length = instance.length;
    let i = 0;
    let stop = false;
    if ($prefixItems !== void 0) {
      const keywordLocation = `${schemaLocation}/prefixItems`;
      const length2 = Math.min($prefixItems.length, length);
      for (; i < length2; i++) {
        const result = validate(instance[i], $prefixItems[i], draft, lookup, shortCircuit, recursiveAnchor, `${instanceLocation}/${i}`, `${keywordLocation}/${i}`);
        evaluated[i] = true;
        if (!result.valid) {
          stop = shortCircuit;
          errors.push({
            instanceLocation,
            keyword: "prefixItems",
            keywordLocation,
            error: `Items did not match schema.`
          }, ...result.errors);
          if (stop)
            break;
        }
      }
    }
    if ($items !== void 0) {
      const keywordLocation = `${schemaLocation}/items`;
      if (Array.isArray($items)) {
        const length2 = Math.min($items.length, length);
        for (; i < length2; i++) {
          const result = validate(instance[i], $items[i], draft, lookup, shortCircuit, recursiveAnchor, `${instanceLocation}/${i}`, `${keywordLocation}/${i}`);
          evaluated[i] = true;
          if (!result.valid) {
            stop = shortCircuit;
            errors.push({
              instanceLocation,
              keyword: "items",
              keywordLocation,
              error: `Items did not match schema.`
            }, ...result.errors);
            if (stop)
              break;
          }
        }
      } else {
        for (; i < length; i++) {
          const result = validate(instance[i], $items, draft, lookup, shortCircuit, recursiveAnchor, `${instanceLocation}/${i}`, keywordLocation);
          evaluated[i] = true;
          if (!result.valid) {
            stop = shortCircuit;
            errors.push({
              instanceLocation,
              keyword: "items",
              keywordLocation,
              error: `Items did not match schema.`
            }, ...result.errors);
            if (stop)
              break;
          }
        }
      }
      if (!stop && $additionalItems !== void 0) {
        const keywordLocation2 = `${schemaLocation}/additionalItems`;
        for (; i < length; i++) {
          const result = validate(instance[i], $additionalItems, draft, lookup, shortCircuit, recursiveAnchor, `${instanceLocation}/${i}`, keywordLocation2);
          evaluated[i] = true;
          if (!result.valid) {
            stop = shortCircuit;
            errors.push({
              instanceLocation,
              keyword: "additionalItems",
              keywordLocation: keywordLocation2,
              error: `Items did not match additional items schema.`
            }, ...result.errors);
          }
        }
      }
    }
    if ($contains !== void 0) {
      if (length === 0 && $minContains === void 0) {
        errors.push({
          instanceLocation,
          keyword: "contains",
          keywordLocation: `${schemaLocation}/contains`,
          error: `Array is empty. It must contain at least one item matching the schema.`
        });
      } else if ($minContains !== void 0 && length < $minContains) {
        errors.push({
          instanceLocation,
          keyword: "minContains",
          keywordLocation: `${schemaLocation}/minContains`,
          error: `Array has less items (${length}) than minContains (${$minContains}).`
        });
      } else {
        const keywordLocation = `${schemaLocation}/contains`;
        const errorsLength = errors.length;
        let contained = 0;
        for (let j = 0; j < length; j++) {
          const result = validate(instance[j], $contains, draft, lookup, shortCircuit, recursiveAnchor, `${instanceLocation}/${j}`, keywordLocation);
          if (result.valid) {
            evaluated[j] = true;
            contained++;
          } else {
            errors.push(...result.errors);
          }
        }
        if (contained >= ($minContains || 0)) {
          errors.length = errorsLength;
        }
        if ($minContains === void 0 && contained === 0) {
          errors.splice(errorsLength, 0, {
            instanceLocation,
            keyword: "contains",
            keywordLocation,
            error: `Array does not contain item matching schema.`
          });
        } else if ($minContains !== void 0 && contained < $minContains) {
          errors.push({
            instanceLocation,
            keyword: "minContains",
            keywordLocation: `${schemaLocation}/minContains`,
            error: `Array must contain at least ${$minContains} items matching schema. Only ${contained} items were found.`
          });
        } else if ($maxContains !== void 0 && contained > $maxContains) {
          errors.push({
            instanceLocation,
            keyword: "maxContains",
            keywordLocation: `${schemaLocation}/maxContains`,
            error: `Array may contain at most ${$maxContains} items matching schema. ${contained} items were found.`
          });
        }
      }
    }
    if (!stop && $unevaluatedItems !== void 0) {
      const keywordLocation = `${schemaLocation}/unevaluatedItems`;
      for (i; i < length; i++) {
        if (evaluated[i]) {
          continue;
        }
        const result = validate(instance[i], $unevaluatedItems, draft, lookup, shortCircuit, recursiveAnchor, `${instanceLocation}/${i}`, keywordLocation);
        evaluated[i] = true;
        if (!result.valid) {
          errors.push({
            instanceLocation,
            keyword: "unevaluatedItems",
            keywordLocation,
            error: `Items did not match unevaluated items schema.`
          }, ...result.errors);
        }
      }
    }
    if ($uniqueItems) {
      for (let j = 0; j < length; j++) {
        const a = instance[j];
        const ao = typeof a === "object" && a !== null;
        for (let k = 0; k < length; k++) {
          if (j === k) {
            continue;
          }
          const b = instance[k];
          const bo = typeof b === "object" && b !== null;
          if (a === b || ao && bo && deepCompareStrict(a, b)) {
            errors.push({
              instanceLocation,
              keyword: "uniqueItems",
              keywordLocation: `${schemaLocation}/uniqueItems`,
              error: `Duplicate items at indexes ${j} and ${k}.`
            });
            j = Number.MAX_SAFE_INTEGER;
            k = Number.MAX_SAFE_INTEGER;
          }
        }
      }
    }
  } else if (instanceType === "number") {
    if (draft === "4") {
      if ($minimum !== void 0 && ($exclusiveMinimum === true && instance <= $minimum || instance < $minimum)) {
        errors.push({
          instanceLocation,
          keyword: "minimum",
          keywordLocation: `${schemaLocation}/minimum`,
          error: `${instance} is less than ${$exclusiveMinimum ? "or equal to " : ""} ${$minimum}.`
        });
      }
      if ($maximum !== void 0 && ($exclusiveMaximum === true && instance >= $maximum || instance > $maximum)) {
        errors.push({
          instanceLocation,
          keyword: "maximum",
          keywordLocation: `${schemaLocation}/maximum`,
          error: `${instance} is greater than ${$exclusiveMaximum ? "or equal to " : ""} ${$maximum}.`
        });
      }
    } else {
      if ($minimum !== void 0 && instance < $minimum) {
        errors.push({
          instanceLocation,
          keyword: "minimum",
          keywordLocation: `${schemaLocation}/minimum`,
          error: `${instance} is less than ${$minimum}.`
        });
      }
      if ($maximum !== void 0 && instance > $maximum) {
        errors.push({
          instanceLocation,
          keyword: "maximum",
          keywordLocation: `${schemaLocation}/maximum`,
          error: `${instance} is greater than ${$maximum}.`
        });
      }
      if ($exclusiveMinimum !== void 0 && instance <= $exclusiveMinimum) {
        errors.push({
          instanceLocation,
          keyword: "exclusiveMinimum",
          keywordLocation: `${schemaLocation}/exclusiveMinimum`,
          error: `${instance} is less than ${$exclusiveMinimum}.`
        });
      }
      if ($exclusiveMaximum !== void 0 && instance >= $exclusiveMaximum) {
        errors.push({
          instanceLocation,
          keyword: "exclusiveMaximum",
          keywordLocation: `${schemaLocation}/exclusiveMaximum`,
          error: `${instance} is greater than or equal to ${$exclusiveMaximum}.`
        });
      }
    }
    if ($multipleOf !== void 0) {
      if (!isMultipleOf(instance, $multipleOf)) {
        errors.push({
          instanceLocation,
          keyword: "multipleOf",
          keywordLocation: `${schemaLocation}/multipleOf`,
          error: `${instance} is not a multiple of ${$multipleOf}.`
        });
      }
    }
  } else if (instanceType === "string") {
    const length = $minLength === void 0 && $maxLength === void 0 ? 0 : ucs2length(instance);
    if ($minLength !== void 0 && length < $minLength) {
      errors.push({
        instanceLocation,
        keyword: "minLength",
        keywordLocation: `${schemaLocation}/minLength`,
        error: `String is too short (${length} < ${$minLength}).`
      });
    }
    if ($maxLength !== void 0 && length > $maxLength) {
      errors.push({
        instanceLocation,
        keyword: "maxLength",
        keywordLocation: `${schemaLocation}/maxLength`,
        error: `String is too long (${length} > ${$maxLength}).`
      });
    }
    if ($pattern !== void 0 && !new RegExp($pattern, "u").test(instance)) {
      errors.push({
        instanceLocation,
        keyword: "pattern",
        keywordLocation: `${schemaLocation}/pattern`,
        error: `String does not match pattern.`
      });
    }
    if ($format !== void 0 && format[$format] && !format[$format](instance)) {
      errors.push({
        instanceLocation,
        keyword: "format",
        keywordLocation: `${schemaLocation}/format`,
        error: `String does not match format "${$format}".`
      });
    }
  }
  return { valid: errors.length === 0, errors };
}

// ../../node_modules/.pnpm/@cfworker+json-schema@4.1.9/node_modules/@cfworker/json-schema/dist/esm/validator.js
var Validator = class {
  schema;
  draft;
  shortCircuit;
  lookup;
  constructor(schema4, draft = "2019-09", shortCircuit = true) {
    this.schema = schema4;
    this.draft = draft;
    this.shortCircuit = shortCircuit;
    this.lookup = dereference(schema4);
  }
  validate(instance) {
    return validate(instance, this.schema, this.draft, this.lookup, this.shortCircuit);
  }
  addSchema(schema4, id) {
    if (id) {
      schema4 = { ...schema4, $id: id };
    }
    dereference(schema4, this.lookup);
  }
};

// src/.gen/harness-check.js
var harness_check_default = validate20;
var schema31 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "title": "Harness file (spec v0.7, release 0.7.8)", "description": "Structure of a resolved harness (spec sections 2, 2.1, 3, 5.1, 6, 8.2, 9.4, 12). Engines also check what a schema cannot express: ids unique across tools and handlers, tool names and aliases unique, a request's tools declared, host value names declared once, unique hook ids, hook references to declared handlers and tools, that every embedded schema compiles, the placeholders of the texts (8.2) and the host-value placeholders of hooks' with strings (2.1), a response format's schema (9.5), the with members a changed condition names and the hooks it names (5.5), a launched harness's validity and its join's form (3.2, 13.1).", "type": "object", "required": ["spec", "name", "prompt"], "additionalProperties": false, "properties": { "spec": { "const": "harness/0.7.8" }, "name": { "type": "string", "minLength": 1 }, "prompt": { "type": "string" }, "tools": { "type": "object", "propertyNames": { "$ref": "#/$defs/id", "anyOf": [{ "const": "core_spawn" }, { "not": { "pattern": "^core_" } }] }, "properties": { "core_spawn": { "$ref": "#/$defs/spawn" } }, "additionalProperties": { "$ref": "#/$defs/tool" } }, "handlers": { "type": "object", "propertyNames": { "$ref": "#/$defs/id", "not": { "pattern": "^core_" } }, "additionalProperties": { "$ref": "#/$defs/handler" } }, "hooks": { "type": "array", "items": { "$ref": "#/$defs/hook" } }, "argument_text": { "anyOf": [{ "enum": ["model_order", "sorted_ascii", "as_sent", "python_dumps"] }, { "type": "object", "required": ["form", "ascii"], "additionalProperties": false, "properties": { "form": { "const": "python_dumps" }, "ascii": { "type": "boolean" } } }] }, "host_values": { "type": "array", "items": { "anyOf": [{ "$ref": "#/$defs/value_name" }, { "type": "object", "required": ["name"], "additionalProperties": false, "properties": { "name": { "$ref": "#/$defs/value_name" }, "refresh": { "const": "request" } } }] } }, "texts": { "type": "object", "additionalProperties": false, "properties": { "unknown_tool": { "type": "string" }, "invalid_arguments": { "type": "string" }, "malformed_arguments": { "type": "string" }, "tool_error": { "type": "string" }, "over_reply_limit": { "type": "string" }, "deferred_expired": { "type": "string" } } }, "limits": { "type": "object", "additionalProperties": false, "properties": { "max_steps": { "$ref": "#/$defs/count" }, "max_tool_calls": { "$ref": "#/$defs/count" }, "max_depth": { "$ref": "#/$defs/count" }, "max_continues": { "$ref": "#/$defs/count" }, "max_hook_text": { "$ref": "#/$defs/count" }, "timeout_ms": { "$ref": "#/$defs/count" }, "max_context_text": { "$ref": "#/$defs/count" } } }, "check_arguments": { "$ref": "#/$defs/check_arguments" }, "name_match": { "enum": ["exact", "normalized"] }, "name_shown": { "enum": ["model", "resolved"] }, "tool_concurrency": { "enum": ["sequential", "parallel"] }, "request": { "$ref": "#/$defs/request" }, "start": { "enum": ["user", "request"] }, "session": { "$ref": "#/$defs/session" }, "tool_order": { "enum": ["member", "activation"] } }, "$defs": { "id": { "type": "string", "pattern": "^[a-zA-Z0-9_-]{1,64}$" }, "count": { "type": "integer", "minimum": 0 }, "message": { "type": "object", "required": ["role"], "additionalProperties": false, "properties": { "role": { "enum": ["system", "developer", "user", "assistant"] }, "group": { "type": "string" }, "lead": { "type": "boolean" } }, "if": { "properties": { "role": { "const": "assistant" } } }, "then": { "not": { "anyOf": [{ "required": ["group"] }, { "required": ["lead"] }] } } }, "schema": { "type": "object", "properties": { "$schema": { "enum": ["https://json-schema.org/draft/2020-12/schema", "http://json-schema.org/draft-07/schema#", "http://json-schema.org/draft-07/schema"] } }, "$ref": "https://json-schema.org/draft/2020-12/schema" }, "tool": { "type": "object", "required": ["description", "input"], "additionalProperties": false, "properties": { "description": { "type": "string" }, "input": { "$ref": "#/$defs/schema" }, "output": { "$ref": "#/$defs/schema" }, "check_arguments": { "$ref": "#/$defs/check_arguments" }, "aliases": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "type": "string", "minLength": 1 } }, "offered": { "type": ["boolean", "string"] }, "detach": { "type": "boolean" }, "deliver": { "enum": ["next_turn", "pending"] }, "max_per_reply": { "type": "integer", "minimum": 1 }, "launch": { "type": "object" }, "task": { "type": "string" }, "each": { "type": "string" }, "max_concurrent": { "type": "integer", "minimum": 1 }, "join": { "$ref": "#/$defs/join" } }, "allOf": [{ "if": { "required": ["deliver"] }, "then": { "required": ["detach"], "properties": { "detach": { "const": true } } } }, { "if": { "anyOf": [{ "required": ["task"] }, { "required": ["each"] }] }, "then": { "required": ["launch"] } }, { "if": { "anyOf": [{ "required": ["max_concurrent"] }, { "required": ["join"] }] }, "then": { "required": ["each"] } }, { "if": { "required": ["each"] }, "then": { "required": ["join"] } }, { "if": { "required": ["launch"] }, "then": { "not": { "required": ["detach"] } } }] }, "spawn": { "type": "object", "additionalProperties": false, "properties": { "description": { "type": "string" } } }, "handler": { "type": "object", "additionalProperties": false, "properties": { "description": { "type": "string" }, "input": { "$ref": "#/$defs/schema" }, "detach": { "type": "boolean" }, "deliver": { "enum": ["next_turn", "pending"] }, "history": { "$ref": "#/$defs/history" }, "launch": { "type": "object" }, "task": { "type": "string" }, "each": { "type": "string" }, "max_concurrent": { "type": "integer", "minimum": 1 }, "join": { "$ref": "#/$defs/join" } }, "allOf": [{ "if": { "required": ["deliver"] }, "then": { "required": ["detach"], "properties": { "detach": { "const": true } } } }, { "if": { "anyOf": [{ "required": ["task"] }, { "required": ["each"] }] }, "then": { "required": ["launch"] } }, { "if": { "anyOf": [{ "required": ["max_concurrent"] }, { "required": ["join"] }] }, "then": { "required": ["each"] } }, { "if": { "required": ["each"] }, "then": { "required": ["join"] } }, { "if": { "required": ["launch"] }, "then": { "not": { "required": ["detach"] } } }] }, "hook": { "type": "object", "required": ["id", "on", "run"], "additionalProperties": false, "properties": { "id": { "type": "string", "pattern": "^[a-zA-Z0-9_.-]{1,64}$" }, "on": { "enum": ["session_start", "user_prompt", "pre_request", "post_response", "pre_check", "pre_tool", "post_tool", "stop", "interrupt"] }, "match": { "anyOf": [{ "const": "*" }, { "$ref": "#/$defs/id" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/id" } }] }, "run": { "$ref": "#/$defs/id" }, "with": { "type": "object" }, "on_failure": { "enum": ["end", "skip"] }, "refresh": { "const": "request" }, "when": { "$ref": "#/$defs/when" }, "cut": { "$ref": "#/$defs/cut" } }, "allOf": [{ "if": { "required": ["on"], "properties": { "on": { "enum": ["session_start", "user_prompt", "pre_request", "post_response", "stop"] } } }, "then": { "not": { "required": ["match"] } } }, { "if": { "required": ["on", "run"], "properties": { "on": { "enum": ["session_start"] }, "run": { "pattern": "^core_" } } }, "then": { "properties": { "run": { "const": "core_context" } } } }, { "if": { "required": ["on", "run"], "properties": { "on": { "const": "pre_request" }, "run": { "pattern": "^core_" } } }, "then": { "properties": { "run": { "enum": ["core_context", "core_end"] } } } }, { "if": { "required": ["on", "run"], "properties": { "on": { "const": "post_response" }, "run": { "pattern": "^core_" } } }, "then": { "properties": { "run": { "const": "core_end" } } } }, { "if": { "required": ["on"], "properties": { "on": { "enum": ["pre_check"] } } }, "then": { "properties": { "run": { "not": { "pattern": "^core_" } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_called_since" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["tool"], "additionalProperties": false, "properties": { "tool": { "anyOf": [{ "$ref": "#/$defs/id" }, { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "$ref": "#/$defs/id" } }] }, "since": { "anyOf": [{ "$ref": "#/$defs/id" }, { "const": "@turn" }] } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_last_result" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["tool", "path", "eq"], "additionalProperties": false, "properties": { "tool": { "$ref": "#/$defs/id" }, "path": { "type": "string" }, "eq": true } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_count" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["tool", "max"], "additionalProperties": false, "properties": { "tool": { "$ref": "#/$defs/id" }, "max": { "$ref": "#/$defs/count" } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_deny" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["text"], "additionalProperties": false, "properties": { "text": { "type": "string" } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_context" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["text"], "additionalProperties": false, "properties": { "text": { "type": "string" }, "wrap": { "type": "boolean" }, "message": { "$ref": "#/$defs/message" }, "role": { "enum": ["user", "developer", "system"] }, "join": { "type": "string" }, "lead": { "type": "boolean" }, "transient": { "enum": ["request", "until_tool"] }, "before": { "type": "boolean" }, "key": { "type": "string" } } } } } }, { "if": { "required": ["run", "on"], "properties": { "run": { "const": "core_context" }, "on": { "not": { "enum": ["user_prompt", "pre_request", "stop"] } } } }, "then": { "properties": { "with": { "not": { "required": ["wrap"] } } } } }, { "if": { "required": ["run", "on"], "properties": { "run": { "const": "core_context" }, "on": { "not": { "const": "session_start" } } } }, "then": { "properties": { "with": { "not": { "required": ["message"] } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_context" } } }, "then": { "properties": { "with": { "if": { "anyOf": [{ "required": ["role"] }, { "required": ["join"] }, { "required": ["lead"] }, { "required": ["transient"] }, { "required": ["before"] }] }, "then": { "required": ["wrap"], "properties": { "wrap": { "const": false } } } } } } }, { "if": { "required": ["refresh"] }, "then": { "required": ["on", "run", "with"], "properties": { "on": { "const": "session_start" }, "run": { "const": "core_context" }, "with": { "required": ["message"] } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_context" } } }, "then": { "properties": { "with": { "not": { "anyOf": [{ "required": ["transient", "join"] }, { "required": ["transient", "lead"] }, { "required": ["before", "join"] }, { "required": ["before", "lead"] }] } } } } }, { "if": { "required": ["on"], "properties": { "on": { "not": { "enum": ["pre_request", "post_response", "stop"] } } } }, "then": { "not": { "required": ["cut"] } } }, { "if": { "required": ["on"], "properties": { "on": { "not": { "enum": ["pre_request", "post_response", "stop"] } } } }, "then": { "properties": { "when": { "not": { "anyOf": [{ "type": "object", "required": ["count"], "properties": { "count": { "const": "tokens" } } }, { "type": "array", "contains": { "type": "object", "required": ["count"], "properties": { "count": { "const": "tokens" } } } }] } } } } }, { "if": { "required": ["on"], "properties": { "on": { "not": { "enum": ["pre_request", "post_response", "stop", "post_tool"] } } } }, "then": { "properties": { "when": { "not": { "anyOf": [{ "type": "object", "required": ["count"], "properties": { "count": { "const": "messages" } } }, { "type": "array", "contains": { "type": "object", "required": ["count"], "properties": { "count": { "const": "messages" } } } }] } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_end" } } }, "then": { "properties": { "on": { "enum": ["pre_request", "post_response", "post_tool", "stop"] }, "with": { "additionalProperties": false, "properties": { "text": { "type": "string" } } } } } }, { "if": { "required": ["run", "on"], "properties": { "run": { "const": "core_context" }, "on": { "not": { "const": "user_prompt" } } } }, "then": { "properties": { "with": { "not": { "required": ["before"] } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_replace" } } }, "then": { "required": ["with"], "properties": { "on": { "const": "user_prompt" }, "with": { "required": ["text"], "additionalProperties": false, "properties": { "text": { "type": "string" }, "key": { "type": "string" } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_defer" } } }, "then": { "properties": { "on": { "const": "pre_tool" }, "with": { "additionalProperties": false, "properties": { "text": { "type": "string" } } } } } }] }, "value_name": { "type": "string", "pattern": "^[A-Z][A-Z0-9_]*$", "not": { "enum": ["CWD", "HOME", "DATE", "YEAR", "TIMEZONE", "OS", "MODEL", "PROVIDER"] } }, "check_arguments": { "enum": ["schema", "required", "none"] }, "request": { "type": "object", "additionalProperties": false, "properties": { "max_tokens": { "$ref": "#/$defs/count" }, "reasoning_effort": { "type": "string" }, "tool_choice": { "enum": ["auto", "none", "required"] }, "tools": { "type": "array", "uniqueItems": true, "items": { "$ref": "#/$defs/id" } }, "temperature": { "type": "number", "minimum": 0 }, "top_p": { "type": "number", "minimum": 0 }, "n": { "type": "integer", "minimum": 1 }, "response_format": { "$ref": "#/$defs/response_format" }, "reply_check": { "$ref": "#/$defs/reply_check" } } }, "mark": { "anyOf": [{ "enum": ["@turn", "@reply", "@fired", "@compaction"] }, { "$ref": "#/$defs/id" }] }, "since": { "anyOf": [{ "$ref": "#/$defs/mark" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/mark" } }] }, "count_condition": { "type": "object", "required": ["count"], "additionalProperties": false, "properties": { "count": { "enum": ["steps", "replies", "calls", "failed_calls", "fired", "messages", "tokens"] }, "since": { "$ref": "#/$defs/since" }, "min": { "anyOf": [{ "$ref": "#/$defs/tokens_bound" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/tokens_bound" } }] }, "max": { "anyOf": [{ "$ref": "#/$defs/tokens_bound" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/tokens_bound" } }] } }, "anyOf": [{ "required": ["min"] }, { "required": ["max"] }], "allOf": [{ "if": { "properties": { "count": { "enum": ["messages", "tokens"] } } }, "then": { "not": { "required": ["since"] } } }, { "if": { "properties": { "count": { "not": { "const": "tokens" } } } }, "then": { "properties": { "min": { "type": "integer" }, "max": { "type": "integer" } } } }] }, "call_predicate": { "type": "object", "additionalProperties": false, "properties": { "tool": { "anyOf": [{ "$ref": "#/$defs/id" }, { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "$ref": "#/$defs/id" } }] }, "ok": { "type": "boolean" }, "malformed": { "type": "boolean" }, "matches": { "type": "string" } } }, "streak_condition": { "type": "object", "required": ["streak", "min"], "additionalProperties": false, "properties": { "streak": { "enum": ["calls", "steps"] }, "where": { "$ref": "#/$defs/call_predicate" }, "same": { "enum": ["call", "result"] }, "since": { "$ref": "#/$defs/since" }, "min": { "type": "integer", "minimum": 1 } } }, "condition": { "oneOf": [{ "$ref": "#/$defs/count_condition" }, { "$ref": "#/$defs/streak_condition" }, { "$ref": "#/$defs/changed_condition" }] }, "when": { "anyOf": [{ "$ref": "#/$defs/condition" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/condition" } }] }, "cut": { "type": "object", "additionalProperties": false, "properties": { "tokens": { "type": "integer", "minimum": 1 }, "messages": { "type": "integer", "minimum": 1 }, "at": { "enum": ["turn", "user", "any"] } }, "oneOf": [{ "required": ["tokens"] }, { "required": ["messages"] }] }, "history": { "type": "object", "additionalProperties": false, "properties": { "last": { "type": "integer", "minimum": 1 }, "reasoning": { "type": "boolean" }, "strip": { "type": "string" }, "open_result": { "type": "string" }, "ack": { "type": "string" } } }, "tokens_bound": { "anyOf": [{ "type": "integer", "minimum": 0 }, { "$ref": "#/$defs/window_bound" }] }, "window_bound": { "type": "object", "required": ["window"], "additionalProperties": false, "properties": { "window": { "type": "number", "minimum": 0 }, "less": { "type": "integer", "minimum": 0 } } }, "response_format": { "type": "object", "required": ["name", "schema"], "additionalProperties": false, "properties": { "name": { "type": "string", "pattern": "^[a-zA-Z0-9_-]{1,64}$" }, "schema": { "$ref": "#/$defs/schema" }, "strict": { "type": "boolean" } } }, "changed_condition": { "type": "object", "required": ["changed"], "additionalProperties": false, "properties": { "changed": { "type": "string", "minLength": 1 }, "of": { "anyOf": [{ "type": "string", "pattern": "^[a-zA-Z0-9_.-]{1,64}$" }, { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "type": "string", "pattern": "^[a-zA-Z0-9_.-]{1,64}$" } }] } } }, "session": { "type": "object", "additionalProperties": false, "properties": { "history": { "$ref": "#/$defs/session_history" } } }, "session_history": { "type": "object", "additionalProperties": false, "properties": { "each": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "enum": ["task", "answer"] } }, "last": { "type": "integer", "minimum": 1 }, "strip": { "type": "string" } } }, "reply_check": { "type": "object", "additionalProperties": false, "properties": { "schema": { "$ref": "#/$defs/schema" }, "lenient": { "anyOf": [{ "type": "boolean" }, { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "enum": ["fence", "prose", "literals", "quotes", "commas"] } }] } } }, "join": { "anyOf": [{ "enum": ["all_allow", "any_allow", "majority", "collect"] }, { "type": "object", "required": ["quorum"], "additionalProperties": false, "properties": { "quorum": { "type": "integer", "minimum": 1 } } }, { "type": "object", "required": ["launch"], "additionalProperties": false, "properties": { "launch": { "type": "object" } } }] } } };
var schema35 = { "enum": ["schema", "required", "none"] };
var func1 = Object.prototype.hasOwnProperty;
var func2 = require_ucs2length().default;
var pattern4 = new RegExp("^[a-zA-Z0-9_-]{1,64}$", "u");
var pattern5 = new RegExp("^core_", "u");
var pattern26 = new RegExp("^[A-Z][A-Z0-9_]*$", "u");
var schema33 = { "type": "object", "required": ["description", "input"], "additionalProperties": false, "properties": { "description": { "type": "string" }, "input": { "$ref": "#/$defs/schema" }, "output": { "$ref": "#/$defs/schema" }, "check_arguments": { "$ref": "#/$defs/check_arguments" }, "aliases": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "type": "string", "minLength": 1 } }, "offered": { "type": ["boolean", "string"] }, "detach": { "type": "boolean" }, "deliver": { "enum": ["next_turn", "pending"] }, "max_per_reply": { "type": "integer", "minimum": 1 }, "launch": { "type": "object" }, "task": { "type": "string" }, "each": { "type": "string" }, "max_concurrent": { "type": "integer", "minimum": 1 }, "join": { "$ref": "#/$defs/join" } }, "allOf": [{ "if": { "required": ["deliver"] }, "then": { "required": ["detach"], "properties": { "detach": { "const": true } } } }, { "if": { "anyOf": [{ "required": ["task"] }, { "required": ["each"] }] }, "then": { "required": ["launch"] } }, { "if": { "anyOf": [{ "required": ["max_concurrent"] }, { "required": ["join"] }] }, "then": { "required": ["each"] } }, { "if": { "required": ["each"] }, "then": { "required": ["join"] } }, { "if": { "required": ["launch"] }, "then": { "not": { "required": ["detach"] } } }] };
var schema36 = { "anyOf": [{ "enum": ["all_allow", "any_allow", "majority", "collect"] }, { "type": "object", "required": ["quorum"], "additionalProperties": false, "properties": { "quorum": { "type": "integer", "minimum": 1 } } }, { "type": "object", "required": ["launch"], "additionalProperties": false, "properties": { "launch": { "type": "object" } } }] };
var schema34 = { "type": "object", "properties": { "$schema": { "enum": ["https://json-schema.org/draft/2020-12/schema", "http://json-schema.org/draft-07/schema#", "http://json-schema.org/draft-07/schema"] } }, "$ref": "https://json-schema.org/draft/2020-12/schema" };
var schema0 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/schema", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/core": true, "https://json-schema.org/draft/2020-12/vocab/applicator": true, "https://json-schema.org/draft/2020-12/vocab/unevaluated": true, "https://json-schema.org/draft/2020-12/vocab/validation": true, "https://json-schema.org/draft/2020-12/vocab/meta-data": true, "https://json-schema.org/draft/2020-12/vocab/format-annotation": true, "https://json-schema.org/draft/2020-12/vocab/content": true }, "$dynamicAnchor": "meta", "title": "Core and Validation specifications meta-schema", "allOf": [{ "$ref": "meta/core" }, { "$ref": "meta/applicator" }, { "$ref": "meta/unevaluated" }, { "$ref": "meta/validation" }, { "$ref": "meta/meta-data" }, { "$ref": "meta/format-annotation" }, { "$ref": "meta/content" }], "type": ["object", "boolean"], "$comment": "This meta-schema also defines keywords that have appeared in previous drafts in order to prevent incompatible extensions as they remain in common use.", "properties": { "definitions": { "$comment": '"definitions" has been replaced by "$defs".', "type": "object", "additionalProperties": { "$dynamicRef": "#meta" }, "deprecated": true, "default": {} }, "dependencies": { "$comment": '"dependencies" has been split and replaced by "dependentSchemas" and "dependentRequired" in order to serve their differing semantics.', "type": "object", "additionalProperties": { "anyOf": [{ "$dynamicRef": "#meta" }, { "$ref": "meta/validation#/$defs/stringArray" }] }, "deprecated": true, "default": {} }, "$recursiveAnchor": { "$comment": '"$recursiveAnchor" has been replaced by "$dynamicAnchor".', "$ref": "meta/core#/$defs/anchorString", "deprecated": true }, "$recursiveRef": { "$comment": '"$recursiveRef" has been replaced by "$dynamicRef".', "$ref": "meta/core#/$defs/uriReferenceString", "deprecated": true } } };
var schema1 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/meta/core", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/core": true }, "$dynamicAnchor": "meta", "title": "Core vocabulary meta-schema", "type": ["object", "boolean"], "properties": { "$id": { "$ref": "#/$defs/uriReferenceString", "$comment": "Non-empty fragments not allowed.", "pattern": "^[^#]*#?$" }, "$schema": { "$ref": "#/$defs/uriString" }, "$ref": { "$ref": "#/$defs/uriReferenceString" }, "$anchor": { "$ref": "#/$defs/anchorString" }, "$dynamicRef": { "$ref": "#/$defs/uriReferenceString" }, "$dynamicAnchor": { "$ref": "#/$defs/anchorString" }, "$vocabulary": { "type": "object", "propertyNames": { "$ref": "#/$defs/uriString" }, "additionalProperties": { "type": "boolean" } }, "$comment": { "type": "string" }, "$defs": { "type": "object", "additionalProperties": { "$dynamicRef": "#meta" } } }, "$defs": { "anchorString": { "type": "string", "pattern": "^[A-Za-z_][-A-Za-z0-9._]*$" }, "uriString": { "type": "string", "format": "uri" }, "uriReferenceString": { "type": "string", "format": "uri-reference" } } };
var pattern0 = new RegExp("^[^#]*#?$", "u");
var pattern1 = new RegExp("^[A-Za-z_][-A-Za-z0-9._]*$", "u");
function validate1(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate1.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema1.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate1;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.$id !== void 0) {
      let data0 = data.$id;
      if (!(typeof data0 === "string")) {
        const err1 = { instancePath: instancePath + "/$id", schemaPath: "#/$defs/uriReferenceString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
      if (typeof data0 === "string") {
        if (!pattern0.test(data0)) {
          const err2 = { instancePath: instancePath + "/$id", schemaPath: "#/properties/%24id/pattern", keyword: "pattern", params: { pattern: "^[^#]*#?$" }, message: 'must match pattern "^[^#]*#?$"' };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
      }
    }
    if (data.$schema !== void 0) {
      if (!(typeof data.$schema === "string")) {
        const err3 = { instancePath: instancePath + "/$schema", schemaPath: "#/$defs/uriString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.$ref !== void 0) {
      if (!(typeof data.$ref === "string")) {
        const err4 = { instancePath: instancePath + "/$ref", schemaPath: "#/$defs/uriReferenceString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.$anchor !== void 0) {
      let data3 = data.$anchor;
      if (typeof data3 === "string") {
        if (!pattern1.test(data3)) {
          const err5 = { instancePath: instancePath + "/$anchor", schemaPath: "#/$defs/anchorString/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z_][-A-Za-z0-9._]*$" }, message: 'must match pattern "^[A-Za-z_][-A-Za-z0-9._]*$"' };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
      } else {
        const err6 = { instancePath: instancePath + "/$anchor", schemaPath: "#/$defs/anchorString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.$dynamicRef !== void 0) {
      if (!(typeof data.$dynamicRef === "string")) {
        const err7 = { instancePath: instancePath + "/$dynamicRef", schemaPath: "#/$defs/uriReferenceString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    if (data.$dynamicAnchor !== void 0) {
      let data5 = data.$dynamicAnchor;
      if (typeof data5 === "string") {
        if (!pattern1.test(data5)) {
          const err8 = { instancePath: instancePath + "/$dynamicAnchor", schemaPath: "#/$defs/anchorString/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z_][-A-Za-z0-9._]*$" }, message: 'must match pattern "^[A-Za-z_][-A-Za-z0-9._]*$"' };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
      } else {
        const err9 = { instancePath: instancePath + "/$dynamicAnchor", schemaPath: "#/$defs/anchorString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
    if (data.$vocabulary !== void 0) {
      let data6 = data.$vocabulary;
      if (data6 && typeof data6 == "object" && !Array.isArray(data6)) {
        for (const key0 in data6) {
          const _errs22 = errors;
          if (!(typeof key0 === "string")) {
            const err10 = { instancePath: instancePath + "/$vocabulary", schemaPath: "#/$defs/uriString/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key0 };
            if (vErrors === null) {
              vErrors = [err10];
            } else {
              vErrors.push(err10);
            }
            errors++;
          }
          var valid7 = _errs22 === errors;
          if (!valid7) {
            const err11 = { instancePath: instancePath + "/$vocabulary", schemaPath: "#/properties/%24vocabulary/propertyNames", keyword: "propertyNames", params: { propertyName: key0 }, message: "property name must be valid" };
            if (vErrors === null) {
              vErrors = [err11];
            } else {
              vErrors.push(err11);
            }
            errors++;
          }
        }
        for (const key1 in data6) {
          if (typeof data6[key1] !== "boolean") {
            const err12 = { instancePath: instancePath + "/$vocabulary/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/%24vocabulary/additionalProperties/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
            if (vErrors === null) {
              vErrors = [err12];
            } else {
              vErrors.push(err12);
            }
            errors++;
          }
        }
      } else {
        const err13 = { instancePath: instancePath + "/$vocabulary", schemaPath: "#/properties/%24vocabulary/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
    }
    if (data.$comment !== void 0) {
      if (typeof data.$comment !== "string") {
        const err14 = { instancePath: instancePath + "/$comment", schemaPath: "#/properties/%24comment/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
    }
    if (data.$defs !== void 0) {
      let data9 = data.$defs;
      if (data9 && typeof data9 == "object" && !Array.isArray(data9)) {
        for (const key2 in data9) {
          let data10 = data9[key2];
          let _v0 = dynamicAnchors.meta;
          if (_v0) {
            if (!_v0(data10, { instancePath: instancePath + "/$defs/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data9, parentDataProperty: key2, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? _v0.errors : vErrors.concat(_v0.errors);
              errors = vErrors.length;
            } else {
              var props0 = _v0.evaluated.props;
              var items0 = _v0.evaluated.items;
            }
          } else {
            if (!validate1(data10, { instancePath: instancePath + "/$defs/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data9, parentDataProperty: key2, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? validate1.errors : vErrors.concat(validate1.errors);
              errors = vErrors.length;
            } else {
              var props1 = validate1.evaluated.props;
              if (props0 !== true && props1 !== void 0) {
                if (props1 === true) {
                  props0 = true;
                } else {
                  props0 = props0 || {};
                  Object.assign(props0, props1);
                }
              }
              var items1 = validate1.evaluated.items;
              if (items0 !== true && items1 !== void 0) {
                items0 = items1 === true ? true : items0 > items1 ? items0 : items1;
              }
            }
          }
        }
      } else {
        const err15 = { instancePath: instancePath + "/$defs", schemaPath: "#/properties/%24defs/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err15];
        } else {
          vErrors.push(err15);
        }
        errors++;
      }
    }
  }
  validate1.errors = vErrors;
  return errors === 0;
}
validate1.evaluated = { "props": { "$id": true, "$schema": true, "$ref": true, "$anchor": true, "$dynamicRef": true, "$dynamicAnchor": true, "$vocabulary": true, "$comment": true, "$defs": true }, "dynamicProps": false, "dynamicItems": false };
var schema9 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/meta/applicator", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/applicator": true }, "$dynamicAnchor": "meta", "title": "Applicator vocabulary meta-schema", "type": ["object", "boolean"], "properties": { "prefixItems": { "$ref": "#/$defs/schemaArray" }, "items": { "$dynamicRef": "#meta" }, "contains": { "$dynamicRef": "#meta" }, "additionalProperties": { "$dynamicRef": "#meta" }, "properties": { "type": "object", "additionalProperties": { "$dynamicRef": "#meta" }, "default": {} }, "patternProperties": { "type": "object", "additionalProperties": { "$dynamicRef": "#meta" }, "propertyNames": { "format": "regex" }, "default": {} }, "dependentSchemas": { "type": "object", "additionalProperties": { "$dynamicRef": "#meta" }, "default": {} }, "propertyNames": { "$dynamicRef": "#meta" }, "if": { "$dynamicRef": "#meta" }, "then": { "$dynamicRef": "#meta" }, "else": { "$dynamicRef": "#meta" }, "allOf": { "$ref": "#/$defs/schemaArray" }, "anyOf": { "$ref": "#/$defs/schemaArray" }, "oneOf": { "$ref": "#/$defs/schemaArray" }, "not": { "$dynamicRef": "#meta" } }, "$defs": { "schemaArray": { "type": "array", "minItems": 1, "items": { "$dynamicRef": "#meta" } } } };
function validate4(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate4.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (Array.isArray(data)) {
    if (data.length < 1) {
      const err0 = { instancePath, schemaPath: "#/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    const len0 = data.length;
    for (let i0 = 0; i0 < len0; i0++) {
      let data0 = data[i0];
      let _v0 = dynamicAnchors.meta;
      if (_v0) {
        if (!_v0(data0, { instancePath: instancePath + "/" + i0, parentData: data, parentDataProperty: i0, rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v0.errors : vErrors.concat(_v0.errors);
          errors = vErrors.length;
        } else {
          var props0 = _v0.evaluated.props;
          var items0 = _v0.evaluated.items;
        }
      } else {
        if (!validate4(data0, { instancePath: instancePath + "/" + i0, parentData: data, parentDataProperty: i0, rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate4.errors : vErrors.concat(validate4.errors);
          errors = vErrors.length;
        } else {
          var props1 = validate4.evaluated.props;
          if (props0 !== true && props1 !== void 0) {
            if (props1 === true) {
              props0 = true;
            } else {
              props0 = props0 || {};
              Object.assign(props0, props1);
            }
          }
          var items1 = validate4.evaluated.items;
          if (items0 !== true && items1 !== void 0) {
            items0 = items1 === true ? true : items0 > items1 ? items0 : items1;
          }
        }
      }
    }
  } else {
    const err1 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "array" }, message: "must be array" };
    if (vErrors === null) {
      vErrors = [err1];
    } else {
      vErrors.push(err1);
    }
    errors++;
  }
  validate4.errors = vErrors;
  return errors === 0;
}
validate4.evaluated = { "items": true, "dynamicProps": false, "dynamicItems": false };
function validate3(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate3.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema9.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate3;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.prefixItems !== void 0) {
      if (!validate4(data.prefixItems, { instancePath: instancePath + "/prefixItems", parentData: data, parentDataProperty: "prefixItems", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate4.errors : vErrors.concat(validate4.errors);
        errors = vErrors.length;
      }
    }
    if (data.items !== void 0) {
      let data1 = data.items;
      let _v0 = dynamicAnchors.meta;
      if (_v0) {
        if (!_v0(data1, { instancePath: instancePath + "/items", parentData: data, parentDataProperty: "items", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v0.errors : vErrors.concat(_v0.errors);
          errors = vErrors.length;
        } else {
          var props0 = _v0.evaluated.props;
          var items0 = _v0.evaluated.items;
        }
      } else {
        if (!validate3(data1, { instancePath: instancePath + "/items", parentData: data, parentDataProperty: "items", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props1 = validate3.evaluated.props;
          if (props0 !== true && props1 !== void 0) {
            if (props1 === true) {
              props0 = true;
            } else {
              props0 = props0 || {};
              Object.assign(props0, props1);
            }
          }
          var items1 = validate3.evaluated.items;
          if (items0 !== true && items1 !== void 0) {
            items0 = items1 === true ? true : items0 > items1 ? items0 : items1;
          }
        }
      }
    }
    if (data.contains !== void 0) {
      let data2 = data.contains;
      let _v1 = dynamicAnchors.meta;
      if (_v1) {
        if (!_v1(data2, { instancePath: instancePath + "/contains", parentData: data, parentDataProperty: "contains", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v1.errors : vErrors.concat(_v1.errors);
          errors = vErrors.length;
        } else {
          var props2 = _v1.evaluated.props;
          var items2 = _v1.evaluated.items;
        }
      } else {
        if (!validate3(data2, { instancePath: instancePath + "/contains", parentData: data, parentDataProperty: "contains", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props3 = validate3.evaluated.props;
          if (props2 !== true && props3 !== void 0) {
            if (props3 === true) {
              props2 = true;
            } else {
              props2 = props2 || {};
              Object.assign(props2, props3);
            }
          }
          var items3 = validate3.evaluated.items;
          if (items2 !== true && items3 !== void 0) {
            items2 = items3 === true ? true : items2 > items3 ? items2 : items3;
          }
        }
      }
    }
    if (data.additionalProperties !== void 0) {
      let data3 = data.additionalProperties;
      let _v2 = dynamicAnchors.meta;
      if (_v2) {
        if (!_v2(data3, { instancePath: instancePath + "/additionalProperties", parentData: data, parentDataProperty: "additionalProperties", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v2.errors : vErrors.concat(_v2.errors);
          errors = vErrors.length;
        } else {
          var props4 = _v2.evaluated.props;
          var items4 = _v2.evaluated.items;
        }
      } else {
        if (!validate3(data3, { instancePath: instancePath + "/additionalProperties", parentData: data, parentDataProperty: "additionalProperties", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props5 = validate3.evaluated.props;
          if (props4 !== true && props5 !== void 0) {
            if (props5 === true) {
              props4 = true;
            } else {
              props4 = props4 || {};
              Object.assign(props4, props5);
            }
          }
          var items5 = validate3.evaluated.items;
          if (items4 !== true && items5 !== void 0) {
            items4 = items5 === true ? true : items4 > items5 ? items4 : items5;
          }
        }
      }
    }
    if (data.properties !== void 0) {
      let data4 = data.properties;
      if (data4 && typeof data4 == "object" && !Array.isArray(data4)) {
        for (const key0 in data4) {
          let data5 = data4[key0];
          let _v3 = dynamicAnchors.meta;
          if (_v3) {
            if (!_v3(data5, { instancePath: instancePath + "/properties/" + key0.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data4, parentDataProperty: key0, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? _v3.errors : vErrors.concat(_v3.errors);
              errors = vErrors.length;
            } else {
              var props6 = _v3.evaluated.props;
              var items6 = _v3.evaluated.items;
            }
          } else {
            if (!validate3(data5, { instancePath: instancePath + "/properties/" + key0.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data4, parentDataProperty: key0, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
              errors = vErrors.length;
            } else {
              var props7 = validate3.evaluated.props;
              if (props6 !== true && props7 !== void 0) {
                if (props7 === true) {
                  props6 = true;
                } else {
                  props6 = props6 || {};
                  Object.assign(props6, props7);
                }
              }
              var items7 = validate3.evaluated.items;
              if (items6 !== true && items7 !== void 0) {
                items6 = items7 === true ? true : items6 > items7 ? items6 : items7;
              }
            }
          }
        }
      } else {
        const err1 = { instancePath: instancePath + "/properties", schemaPath: "#/properties/properties/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
    if (data.patternProperties !== void 0) {
      let data6 = data.patternProperties;
      if (data6 && typeof data6 == "object" && !Array.isArray(data6)) {
        for (const key1 in data6) {
          const _errs11 = errors;
          var valid2 = _errs11 === errors;
          if (!valid2) {
            const err2 = { instancePath: instancePath + "/patternProperties", schemaPath: "#/properties/patternProperties/propertyNames", keyword: "propertyNames", params: { propertyName: key1 }, message: "property name must be valid" };
            if (vErrors === null) {
              vErrors = [err2];
            } else {
              vErrors.push(err2);
            }
            errors++;
          }
        }
        for (const key2 in data6) {
          let data7 = data6[key2];
          let _v4 = dynamicAnchors.meta;
          if (_v4) {
            if (!_v4(data7, { instancePath: instancePath + "/patternProperties/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data6, parentDataProperty: key2, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? _v4.errors : vErrors.concat(_v4.errors);
              errors = vErrors.length;
            } else {
              var props8 = _v4.evaluated.props;
              var items8 = _v4.evaluated.items;
            }
          } else {
            if (!validate3(data7, { instancePath: instancePath + "/patternProperties/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data6, parentDataProperty: key2, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
              errors = vErrors.length;
            } else {
              var props9 = validate3.evaluated.props;
              if (props8 !== true && props9 !== void 0) {
                if (props9 === true) {
                  props8 = true;
                } else {
                  props8 = props8 || {};
                  Object.assign(props8, props9);
                }
              }
              var items9 = validate3.evaluated.items;
              if (items8 !== true && items9 !== void 0) {
                items8 = items9 === true ? true : items8 > items9 ? items8 : items9;
              }
            }
          }
        }
      } else {
        const err3 = { instancePath: instancePath + "/patternProperties", schemaPath: "#/properties/patternProperties/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.dependentSchemas !== void 0) {
      let data8 = data.dependentSchemas;
      if (data8 && typeof data8 == "object" && !Array.isArray(data8)) {
        for (const key3 in data8) {
          let data9 = data8[key3];
          let _v5 = dynamicAnchors.meta;
          if (_v5) {
            if (!_v5(data9, { instancePath: instancePath + "/dependentSchemas/" + key3.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data8, parentDataProperty: key3, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? _v5.errors : vErrors.concat(_v5.errors);
              errors = vErrors.length;
            } else {
              var props10 = _v5.evaluated.props;
              var items10 = _v5.evaluated.items;
            }
          } else {
            if (!validate3(data9, { instancePath: instancePath + "/dependentSchemas/" + key3.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data8, parentDataProperty: key3, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
              errors = vErrors.length;
            } else {
              var props11 = validate3.evaluated.props;
              if (props10 !== true && props11 !== void 0) {
                if (props11 === true) {
                  props10 = true;
                } else {
                  props10 = props10 || {};
                  Object.assign(props10, props11);
                }
              }
              var items11 = validate3.evaluated.items;
              if (items10 !== true && items11 !== void 0) {
                items10 = items11 === true ? true : items10 > items11 ? items10 : items11;
              }
            }
          }
        }
      } else {
        const err4 = { instancePath: instancePath + "/dependentSchemas", schemaPath: "#/properties/dependentSchemas/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.propertyNames !== void 0) {
      let data10 = data.propertyNames;
      let _v6 = dynamicAnchors.meta;
      if (_v6) {
        if (!_v6(data10, { instancePath: instancePath + "/propertyNames", parentData: data, parentDataProperty: "propertyNames", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v6.errors : vErrors.concat(_v6.errors);
          errors = vErrors.length;
        } else {
          var props12 = _v6.evaluated.props;
          var items12 = _v6.evaluated.items;
        }
      } else {
        if (!validate3(data10, { instancePath: instancePath + "/propertyNames", parentData: data, parentDataProperty: "propertyNames", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props13 = validate3.evaluated.props;
          if (props12 !== true && props13 !== void 0) {
            if (props13 === true) {
              props12 = true;
            } else {
              props12 = props12 || {};
              Object.assign(props12, props13);
            }
          }
          var items13 = validate3.evaluated.items;
          if (items12 !== true && items13 !== void 0) {
            items12 = items13 === true ? true : items12 > items13 ? items12 : items13;
          }
        }
      }
    }
    if (data.if !== void 0) {
      let data11 = data.if;
      let _v7 = dynamicAnchors.meta;
      if (_v7) {
        if (!_v7(data11, { instancePath: instancePath + "/if", parentData: data, parentDataProperty: "if", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v7.errors : vErrors.concat(_v7.errors);
          errors = vErrors.length;
        } else {
          var props14 = _v7.evaluated.props;
          var items14 = _v7.evaluated.items;
        }
      } else {
        if (!validate3(data11, { instancePath: instancePath + "/if", parentData: data, parentDataProperty: "if", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props15 = validate3.evaluated.props;
          if (props14 !== true && props15 !== void 0) {
            if (props15 === true) {
              props14 = true;
            } else {
              props14 = props14 || {};
              Object.assign(props14, props15);
            }
          }
          var items15 = validate3.evaluated.items;
          if (items14 !== true && items15 !== void 0) {
            items14 = items15 === true ? true : items14 > items15 ? items14 : items15;
          }
        }
      }
    }
    if (data.then !== void 0) {
      let data12 = data.then;
      let _v8 = dynamicAnchors.meta;
      if (_v8) {
        if (!_v8(data12, { instancePath: instancePath + "/then", parentData: data, parentDataProperty: "then", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v8.errors : vErrors.concat(_v8.errors);
          errors = vErrors.length;
        } else {
          var props16 = _v8.evaluated.props;
          var items16 = _v8.evaluated.items;
        }
      } else {
        if (!validate3(data12, { instancePath: instancePath + "/then", parentData: data, parentDataProperty: "then", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props17 = validate3.evaluated.props;
          if (props16 !== true && props17 !== void 0) {
            if (props17 === true) {
              props16 = true;
            } else {
              props16 = props16 || {};
              Object.assign(props16, props17);
            }
          }
          var items17 = validate3.evaluated.items;
          if (items16 !== true && items17 !== void 0) {
            items16 = items17 === true ? true : items16 > items17 ? items16 : items17;
          }
        }
      }
    }
    if (data.else !== void 0) {
      let data13 = data.else;
      let _v9 = dynamicAnchors.meta;
      if (_v9) {
        if (!_v9(data13, { instancePath: instancePath + "/else", parentData: data, parentDataProperty: "else", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v9.errors : vErrors.concat(_v9.errors);
          errors = vErrors.length;
        } else {
          var props18 = _v9.evaluated.props;
          var items18 = _v9.evaluated.items;
        }
      } else {
        if (!validate3(data13, { instancePath: instancePath + "/else", parentData: data, parentDataProperty: "else", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props19 = validate3.evaluated.props;
          if (props18 !== true && props19 !== void 0) {
            if (props19 === true) {
              props18 = true;
            } else {
              props18 = props18 || {};
              Object.assign(props18, props19);
            }
          }
          var items19 = validate3.evaluated.items;
          if (items18 !== true && items19 !== void 0) {
            items18 = items19 === true ? true : items18 > items19 ? items18 : items19;
          }
        }
      }
    }
    if (data.allOf !== void 0) {
      if (!validate4(data.allOf, { instancePath: instancePath + "/allOf", parentData: data, parentDataProperty: "allOf", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate4.errors : vErrors.concat(validate4.errors);
        errors = vErrors.length;
      }
    }
    if (data.anyOf !== void 0) {
      if (!validate4(data.anyOf, { instancePath: instancePath + "/anyOf", parentData: data, parentDataProperty: "anyOf", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate4.errors : vErrors.concat(validate4.errors);
        errors = vErrors.length;
      }
    }
    if (data.oneOf !== void 0) {
      if (!validate4(data.oneOf, { instancePath: instancePath + "/oneOf", parentData: data, parentDataProperty: "oneOf", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate4.errors : vErrors.concat(validate4.errors);
        errors = vErrors.length;
      }
    }
    if (data.not !== void 0) {
      let data17 = data.not;
      let _v10 = dynamicAnchors.meta;
      if (_v10) {
        if (!_v10(data17, { instancePath: instancePath + "/not", parentData: data, parentDataProperty: "not", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v10.errors : vErrors.concat(_v10.errors);
          errors = vErrors.length;
        } else {
          var props20 = _v10.evaluated.props;
          var items20 = _v10.evaluated.items;
        }
      } else {
        if (!validate3(data17, { instancePath: instancePath + "/not", parentData: data, parentDataProperty: "not", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
          errors = vErrors.length;
        } else {
          var props21 = validate3.evaluated.props;
          if (props20 !== true && props21 !== void 0) {
            if (props21 === true) {
              props20 = true;
            } else {
              props20 = props20 || {};
              Object.assign(props20, props21);
            }
          }
          var items21 = validate3.evaluated.items;
          if (items20 !== true && items21 !== void 0) {
            items20 = items21 === true ? true : items20 > items21 ? items20 : items21;
          }
        }
      }
    }
  }
  validate3.errors = vErrors;
  return errors === 0;
}
validate3.evaluated = { "props": { "prefixItems": true, "items": true, "contains": true, "additionalProperties": true, "properties": true, "patternProperties": true, "dependentSchemas": true, "propertyNames": true, "if": true, "then": true, "else": true, "allOf": true, "anyOf": true, "oneOf": true, "not": true }, "dynamicProps": false, "dynamicItems": false };
var schema11 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/meta/unevaluated", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/unevaluated": true }, "$dynamicAnchor": "meta", "title": "Unevaluated applicator vocabulary meta-schema", "type": ["object", "boolean"], "properties": { "unevaluatedItems": { "$dynamicRef": "#meta" }, "unevaluatedProperties": { "$dynamicRef": "#meta" } } };
function validate10(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate10.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema11.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate10;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.unevaluatedItems !== void 0) {
      let data0 = data.unevaluatedItems;
      let _v0 = dynamicAnchors.meta;
      if (_v0) {
        if (!_v0(data0, { instancePath: instancePath + "/unevaluatedItems", parentData: data, parentDataProperty: "unevaluatedItems", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v0.errors : vErrors.concat(_v0.errors);
          errors = vErrors.length;
        } else {
          var props0 = _v0.evaluated.props;
          var items0 = _v0.evaluated.items;
        }
      } else {
        if (!validate10(data0, { instancePath: instancePath + "/unevaluatedItems", parentData: data, parentDataProperty: "unevaluatedItems", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate10.errors : vErrors.concat(validate10.errors);
          errors = vErrors.length;
        } else {
          var props1 = validate10.evaluated.props;
          if (props0 !== true && props1 !== void 0) {
            if (props1 === true) {
              props0 = true;
            } else {
              props0 = props0 || {};
              Object.assign(props0, props1);
            }
          }
          var items1 = validate10.evaluated.items;
          if (items0 !== true && items1 !== void 0) {
            items0 = items1 === true ? true : items0 > items1 ? items0 : items1;
          }
        }
      }
    }
    if (data.unevaluatedProperties !== void 0) {
      let data1 = data.unevaluatedProperties;
      let _v1 = dynamicAnchors.meta;
      if (_v1) {
        if (!_v1(data1, { instancePath: instancePath + "/unevaluatedProperties", parentData: data, parentDataProperty: "unevaluatedProperties", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v1.errors : vErrors.concat(_v1.errors);
          errors = vErrors.length;
        } else {
          var props2 = _v1.evaluated.props;
          var items2 = _v1.evaluated.items;
        }
      } else {
        if (!validate10(data1, { instancePath: instancePath + "/unevaluatedProperties", parentData: data, parentDataProperty: "unevaluatedProperties", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate10.errors : vErrors.concat(validate10.errors);
          errors = vErrors.length;
        } else {
          var props3 = validate10.evaluated.props;
          if (props2 !== true && props3 !== void 0) {
            if (props3 === true) {
              props2 = true;
            } else {
              props2 = props2 || {};
              Object.assign(props2, props3);
            }
          }
          var items3 = validate10.evaluated.items;
          if (items2 !== true && items3 !== void 0) {
            items2 = items3 === true ? true : items2 > items3 ? items2 : items3;
          }
        }
      }
    }
  }
  validate10.errors = vErrors;
  return errors === 0;
}
validate10.evaluated = { "props": { "unevaluatedItems": true, "unevaluatedProperties": true }, "dynamicProps": false, "dynamicItems": false };
var schema12 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/meta/validation", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/validation": true }, "$dynamicAnchor": "meta", "title": "Validation vocabulary meta-schema", "type": ["object", "boolean"], "properties": { "type": { "anyOf": [{ "$ref": "#/$defs/simpleTypes" }, { "type": "array", "items": { "$ref": "#/$defs/simpleTypes" }, "minItems": 1, "uniqueItems": true }] }, "const": true, "enum": { "type": "array", "items": true }, "multipleOf": { "type": "number", "exclusiveMinimum": 0 }, "maximum": { "type": "number" }, "exclusiveMaximum": { "type": "number" }, "minimum": { "type": "number" }, "exclusiveMinimum": { "type": "number" }, "maxLength": { "$ref": "#/$defs/nonNegativeInteger" }, "minLength": { "$ref": "#/$defs/nonNegativeIntegerDefault0" }, "pattern": { "type": "string", "format": "regex" }, "maxItems": { "$ref": "#/$defs/nonNegativeInteger" }, "minItems": { "$ref": "#/$defs/nonNegativeIntegerDefault0" }, "uniqueItems": { "type": "boolean", "default": false }, "maxContains": { "$ref": "#/$defs/nonNegativeInteger" }, "minContains": { "$ref": "#/$defs/nonNegativeInteger", "default": 1 }, "maxProperties": { "$ref": "#/$defs/nonNegativeInteger" }, "minProperties": { "$ref": "#/$defs/nonNegativeIntegerDefault0" }, "required": { "$ref": "#/$defs/stringArray" }, "dependentRequired": { "type": "object", "additionalProperties": { "$ref": "#/$defs/stringArray" } } }, "$defs": { "nonNegativeInteger": { "type": "integer", "minimum": 0 }, "nonNegativeIntegerDefault0": { "$ref": "#/$defs/nonNegativeInteger", "default": 0 }, "simpleTypes": { "enum": ["array", "boolean", "integer", "null", "number", "object", "string"] }, "stringArray": { "type": "array", "items": { "type": "string" }, "uniqueItems": true, "default": [] } } };
var schema13 = { "enum": ["array", "boolean", "integer", "null", "number", "object", "string"] };
var func0 = require_equal().default;
function validate12(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate12.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema12.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate12;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.type !== void 0) {
      let data0 = data.type;
      const _errs2 = errors;
      let valid1 = false;
      const _errs3 = errors;
      if (!(data0 === "array" || data0 === "boolean" || data0 === "integer" || data0 === "null" || data0 === "number" || data0 === "object" || data0 === "string")) {
        const err1 = { instancePath: instancePath + "/type", schemaPath: "#/$defs/simpleTypes/enum", keyword: "enum", params: { allowedValues: schema13.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
      var _valid0 = _errs3 === errors;
      valid1 = valid1 || _valid0;
      const _errs5 = errors;
      if (Array.isArray(data0)) {
        if (data0.length < 1) {
          const err2 = { instancePath: instancePath + "/type", schemaPath: "#/properties/type/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
        const len0 = data0.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data1 = data0[i0];
          if (!(data1 === "array" || data1 === "boolean" || data1 === "integer" || data1 === "null" || data1 === "number" || data1 === "object" || data1 === "string")) {
            const err3 = { instancePath: instancePath + "/type/" + i0, schemaPath: "#/$defs/simpleTypes/enum", keyword: "enum", params: { allowedValues: schema13.enum }, message: "must be equal to one of the allowed values" };
            if (vErrors === null) {
              vErrors = [err3];
            } else {
              vErrors.push(err3);
            }
            errors++;
          }
        }
        let i1 = data0.length;
        let j0;
        if (i1 > 1) {
          outer0: for (; i1--; ) {
            for (j0 = i1; j0--; ) {
              if (func0(data0[i1], data0[j0])) {
                const err4 = { instancePath: instancePath + "/type", schemaPath: "#/properties/type/anyOf/1/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                break outer0;
              }
            }
          }
        }
      } else {
        const err5 = { instancePath: instancePath + "/type", schemaPath: "#/properties/type/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
      var _valid0 = _errs5 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err6 = { instancePath: instancePath + "/type", schemaPath: "#/properties/type/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      } else {
        errors = _errs2;
        if (vErrors !== null) {
          if (_errs2) {
            vErrors.length = _errs2;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.enum !== void 0) {
      if (!Array.isArray(data.enum)) {
        const err7 = { instancePath: instancePath + "/enum", schemaPath: "#/properties/enum/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    if (data.multipleOf !== void 0) {
      let data3 = data.multipleOf;
      if (typeof data3 == "number") {
        if (data3 <= 0 || isNaN(data3)) {
          const err8 = { instancePath: instancePath + "/multipleOf", schemaPath: "#/properties/multipleOf/exclusiveMinimum", keyword: "exclusiveMinimum", params: { comparison: ">", limit: 0 }, message: "must be > 0" };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
      } else {
        const err9 = { instancePath: instancePath + "/multipleOf", schemaPath: "#/properties/multipleOf/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
    if (data.maximum !== void 0) {
      if (!(typeof data.maximum == "number")) {
        const err10 = { instancePath: instancePath + "/maximum", schemaPath: "#/properties/maximum/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
    }
    if (data.exclusiveMaximum !== void 0) {
      if (!(typeof data.exclusiveMaximum == "number")) {
        const err11 = { instancePath: instancePath + "/exclusiveMaximum", schemaPath: "#/properties/exclusiveMaximum/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err11];
        } else {
          vErrors.push(err11);
        }
        errors++;
      }
    }
    if (data.minimum !== void 0) {
      if (!(typeof data.minimum == "number")) {
        const err12 = { instancePath: instancePath + "/minimum", schemaPath: "#/properties/minimum/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
    }
    if (data.exclusiveMinimum !== void 0) {
      if (!(typeof data.exclusiveMinimum == "number")) {
        const err13 = { instancePath: instancePath + "/exclusiveMinimum", schemaPath: "#/properties/exclusiveMinimum/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
    }
    if (data.maxLength !== void 0) {
      let data8 = data.maxLength;
      if (!(typeof data8 == "number" && (!(data8 % 1) && !isNaN(data8)))) {
        const err14 = { instancePath: instancePath + "/maxLength", schemaPath: "#/$defs/nonNegativeInteger/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
      if (typeof data8 == "number") {
        if (data8 < 0 || isNaN(data8)) {
          const err15 = { instancePath: instancePath + "/maxLength", schemaPath: "#/$defs/nonNegativeInteger/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err15];
          } else {
            vErrors.push(err15);
          }
          errors++;
        }
      }
    }
    if (data.minLength !== void 0) {
      let data9 = data.minLength;
      if (!(typeof data9 == "number" && (!(data9 % 1) && !isNaN(data9)))) {
        const err16 = { instancePath: instancePath + "/minLength", schemaPath: "#/$defs/nonNegativeIntegerDefault0/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err16];
        } else {
          vErrors.push(err16);
        }
        errors++;
      }
      if (typeof data9 == "number") {
        if (data9 < 0 || isNaN(data9)) {
          const err17 = { instancePath: instancePath + "/minLength", schemaPath: "#/$defs/nonNegativeIntegerDefault0/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err17];
          } else {
            vErrors.push(err17);
          }
          errors++;
        }
      }
    }
    if (data.pattern !== void 0) {
      if (!(typeof data.pattern === "string")) {
        const err18 = { instancePath: instancePath + "/pattern", schemaPath: "#/properties/pattern/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
    }
    if (data.maxItems !== void 0) {
      let data11 = data.maxItems;
      if (!(typeof data11 == "number" && (!(data11 % 1) && !isNaN(data11)))) {
        const err19 = { instancePath: instancePath + "/maxItems", schemaPath: "#/$defs/nonNegativeInteger/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err19];
        } else {
          vErrors.push(err19);
        }
        errors++;
      }
      if (typeof data11 == "number") {
        if (data11 < 0 || isNaN(data11)) {
          const err20 = { instancePath: instancePath + "/maxItems", schemaPath: "#/$defs/nonNegativeInteger/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err20];
          } else {
            vErrors.push(err20);
          }
          errors++;
        }
      }
    }
    if (data.minItems !== void 0) {
      let data12 = data.minItems;
      if (!(typeof data12 == "number" && (!(data12 % 1) && !isNaN(data12)))) {
        const err21 = { instancePath: instancePath + "/minItems", schemaPath: "#/$defs/nonNegativeIntegerDefault0/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err21];
        } else {
          vErrors.push(err21);
        }
        errors++;
      }
      if (typeof data12 == "number") {
        if (data12 < 0 || isNaN(data12)) {
          const err22 = { instancePath: instancePath + "/minItems", schemaPath: "#/$defs/nonNegativeIntegerDefault0/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err22];
          } else {
            vErrors.push(err22);
          }
          errors++;
        }
      }
    }
    if (data.uniqueItems !== void 0) {
      if (typeof data.uniqueItems !== "boolean") {
        const err23 = { instancePath: instancePath + "/uniqueItems", schemaPath: "#/properties/uniqueItems/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err23];
        } else {
          vErrors.push(err23);
        }
        errors++;
      }
    }
    if (data.maxContains !== void 0) {
      let data14 = data.maxContains;
      if (!(typeof data14 == "number" && (!(data14 % 1) && !isNaN(data14)))) {
        const err24 = { instancePath: instancePath + "/maxContains", schemaPath: "#/$defs/nonNegativeInteger/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err24];
        } else {
          vErrors.push(err24);
        }
        errors++;
      }
      if (typeof data14 == "number") {
        if (data14 < 0 || isNaN(data14)) {
          const err25 = { instancePath: instancePath + "/maxContains", schemaPath: "#/$defs/nonNegativeInteger/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err25];
          } else {
            vErrors.push(err25);
          }
          errors++;
        }
      }
    }
    if (data.minContains !== void 0) {
      let data15 = data.minContains;
      if (!(typeof data15 == "number" && (!(data15 % 1) && !isNaN(data15)))) {
        const err26 = { instancePath: instancePath + "/minContains", schemaPath: "#/$defs/nonNegativeInteger/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err26];
        } else {
          vErrors.push(err26);
        }
        errors++;
      }
      if (typeof data15 == "number") {
        if (data15 < 0 || isNaN(data15)) {
          const err27 = { instancePath: instancePath + "/minContains", schemaPath: "#/$defs/nonNegativeInteger/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err27];
          } else {
            vErrors.push(err27);
          }
          errors++;
        }
      }
    }
    if (data.maxProperties !== void 0) {
      let data16 = data.maxProperties;
      if (!(typeof data16 == "number" && (!(data16 % 1) && !isNaN(data16)))) {
        const err28 = { instancePath: instancePath + "/maxProperties", schemaPath: "#/$defs/nonNegativeInteger/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err28];
        } else {
          vErrors.push(err28);
        }
        errors++;
      }
      if (typeof data16 == "number") {
        if (data16 < 0 || isNaN(data16)) {
          const err29 = { instancePath: instancePath + "/maxProperties", schemaPath: "#/$defs/nonNegativeInteger/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err29];
          } else {
            vErrors.push(err29);
          }
          errors++;
        }
      }
    }
    if (data.minProperties !== void 0) {
      let data17 = data.minProperties;
      if (!(typeof data17 == "number" && (!(data17 % 1) && !isNaN(data17)))) {
        const err30 = { instancePath: instancePath + "/minProperties", schemaPath: "#/$defs/nonNegativeIntegerDefault0/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err30];
        } else {
          vErrors.push(err30);
        }
        errors++;
      }
      if (typeof data17 == "number") {
        if (data17 < 0 || isNaN(data17)) {
          const err31 = { instancePath: instancePath + "/minProperties", schemaPath: "#/$defs/nonNegativeIntegerDefault0/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err31];
          } else {
            vErrors.push(err31);
          }
          errors++;
        }
      }
    }
    if (data.required !== void 0) {
      let data18 = data.required;
      if (Array.isArray(data18)) {
        const len1 = data18.length;
        for (let i2 = 0; i2 < len1; i2++) {
          if (typeof data18[i2] !== "string") {
            const err32 = { instancePath: instancePath + "/required/" + i2, schemaPath: "#/$defs/stringArray/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err32];
            } else {
              vErrors.push(err32);
            }
            errors++;
          }
        }
        let i3 = data18.length;
        let j1;
        if (i3 > 1) {
          const indices0 = {};
          for (; i3--; ) {
            let item0 = data18[i3];
            if (typeof item0 !== "string") {
              continue;
            }
            if (typeof indices0[item0] == "number") {
              j1 = indices0[item0];
              const err33 = { instancePath: instancePath + "/required", schemaPath: "#/$defs/stringArray/uniqueItems", keyword: "uniqueItems", params: { i: i3, j: j1 }, message: "must NOT have duplicate items (items ## " + j1 + " and " + i3 + " are identical)" };
              if (vErrors === null) {
                vErrors = [err33];
              } else {
                vErrors.push(err33);
              }
              errors++;
              break;
            }
            indices0[item0] = i3;
          }
        }
      } else {
        const err34 = { instancePath: instancePath + "/required", schemaPath: "#/$defs/stringArray/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err34];
        } else {
          vErrors.push(err34);
        }
        errors++;
      }
    }
    if (data.dependentRequired !== void 0) {
      let data20 = data.dependentRequired;
      if (data20 && typeof data20 == "object" && !Array.isArray(data20)) {
        for (const key0 in data20) {
          let data21 = data20[key0];
          if (Array.isArray(data21)) {
            const len2 = data21.length;
            for (let i4 = 0; i4 < len2; i4++) {
              if (typeof data21[i4] !== "string") {
                const err35 = { instancePath: instancePath + "/dependentRequired/" + key0.replace(/~/g, "~0").replace(/\//g, "~1") + "/" + i4, schemaPath: "#/$defs/stringArray/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err35];
                } else {
                  vErrors.push(err35);
                }
                errors++;
              }
            }
            let i5 = data21.length;
            let j2;
            if (i5 > 1) {
              const indices1 = {};
              for (; i5--; ) {
                let item1 = data21[i5];
                if (typeof item1 !== "string") {
                  continue;
                }
                if (typeof indices1[item1] == "number") {
                  j2 = indices1[item1];
                  const err36 = { instancePath: instancePath + "/dependentRequired/" + key0.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/$defs/stringArray/uniqueItems", keyword: "uniqueItems", params: { i: i5, j: j2 }, message: "must NOT have duplicate items (items ## " + j2 + " and " + i5 + " are identical)" };
                  if (vErrors === null) {
                    vErrors = [err36];
                  } else {
                    vErrors.push(err36);
                  }
                  errors++;
                  break;
                }
                indices1[item1] = i5;
              }
            }
          } else {
            const err37 = { instancePath: instancePath + "/dependentRequired/" + key0.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/$defs/stringArray/type", keyword: "type", params: { type: "array" }, message: "must be array" };
            if (vErrors === null) {
              vErrors = [err37];
            } else {
              vErrors.push(err37);
            }
            errors++;
          }
        }
      } else {
        const err38 = { instancePath: instancePath + "/dependentRequired", schemaPath: "#/properties/dependentRequired/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err38];
        } else {
          vErrors.push(err38);
        }
        errors++;
      }
    }
  }
  validate12.errors = vErrors;
  return errors === 0;
}
validate12.evaluated = { "props": { "type": true, "const": true, "enum": true, "multipleOf": true, "maximum": true, "exclusiveMaximum": true, "minimum": true, "exclusiveMinimum": true, "maxLength": true, "minLength": true, "pattern": true, "maxItems": true, "minItems": true, "uniqueItems": true, "maxContains": true, "minContains": true, "maxProperties": true, "minProperties": true, "required": true, "dependentRequired": true }, "dynamicProps": false, "dynamicItems": false };
var schema25 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/meta/meta-data", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/meta-data": true }, "$dynamicAnchor": "meta", "title": "Meta-data vocabulary meta-schema", "type": ["object", "boolean"], "properties": { "title": { "type": "string" }, "description": { "type": "string" }, "default": true, "deprecated": { "type": "boolean", "default": false }, "readOnly": { "type": "boolean", "default": false }, "writeOnly": { "type": "boolean", "default": false }, "examples": { "type": "array", "items": true } } };
function validate14(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate14.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema25.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate14;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.title !== void 0) {
      if (typeof data.title !== "string") {
        const err1 = { instancePath: instancePath + "/title", schemaPath: "#/properties/title/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
    if (data.description !== void 0) {
      if (typeof data.description !== "string") {
        const err2 = { instancePath: instancePath + "/description", schemaPath: "#/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err2];
        } else {
          vErrors.push(err2);
        }
        errors++;
      }
    }
    if (data.deprecated !== void 0) {
      if (typeof data.deprecated !== "boolean") {
        const err3 = { instancePath: instancePath + "/deprecated", schemaPath: "#/properties/deprecated/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.readOnly !== void 0) {
      if (typeof data.readOnly !== "boolean") {
        const err4 = { instancePath: instancePath + "/readOnly", schemaPath: "#/properties/readOnly/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.writeOnly !== void 0) {
      if (typeof data.writeOnly !== "boolean") {
        const err5 = { instancePath: instancePath + "/writeOnly", schemaPath: "#/properties/writeOnly/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
    }
    if (data.examples !== void 0) {
      if (!Array.isArray(data.examples)) {
        const err6 = { instancePath: instancePath + "/examples", schemaPath: "#/properties/examples/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
  }
  validate14.errors = vErrors;
  return errors === 0;
}
validate14.evaluated = { "props": { "title": true, "description": true, "default": true, "deprecated": true, "readOnly": true, "writeOnly": true, "examples": true }, "dynamicProps": false, "dynamicItems": false };
var schema26 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/meta/format-annotation", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/format-annotation": true }, "$dynamicAnchor": "meta", "title": "Format vocabulary meta-schema for annotation results", "type": ["object", "boolean"], "properties": { "format": { "type": "string" } } };
function validate16(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate16.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema26.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate16;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.format !== void 0) {
      if (typeof data.format !== "string") {
        const err1 = { instancePath: instancePath + "/format", schemaPath: "#/properties/format/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
  }
  validate16.errors = vErrors;
  return errors === 0;
}
validate16.evaluated = { "props": { "format": true }, "dynamicProps": false, "dynamicItems": false };
var schema27 = { "$schema": "https://json-schema.org/draft/2020-12/schema", "$id": "https://json-schema.org/draft/2020-12/meta/content", "$vocabulary": { "https://json-schema.org/draft/2020-12/vocab/content": true }, "$dynamicAnchor": "meta", "title": "Content vocabulary meta-schema", "type": ["object", "boolean"], "properties": { "contentEncoding": { "type": "string" }, "contentMediaType": { "type": "string" }, "contentSchema": { "$dynamicRef": "#meta" } } };
function validate18(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate18.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema27.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate18;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.contentEncoding !== void 0) {
      if (typeof data.contentEncoding !== "string") {
        const err1 = { instancePath: instancePath + "/contentEncoding", schemaPath: "#/properties/contentEncoding/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
    if (data.contentMediaType !== void 0) {
      if (typeof data.contentMediaType !== "string") {
        const err2 = { instancePath: instancePath + "/contentMediaType", schemaPath: "#/properties/contentMediaType/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err2];
        } else {
          vErrors.push(err2);
        }
        errors++;
      }
    }
    if (data.contentSchema !== void 0) {
      let data2 = data.contentSchema;
      let _v0 = dynamicAnchors.meta;
      if (_v0) {
        if (!_v0(data2, { instancePath: instancePath + "/contentSchema", parentData: data, parentDataProperty: "contentSchema", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? _v0.errors : vErrors.concat(_v0.errors);
          errors = vErrors.length;
        } else {
          var props0 = _v0.evaluated.props;
          var items0 = _v0.evaluated.items;
        }
      } else {
        if (!validate18(data2, { instancePath: instancePath + "/contentSchema", parentData: data, parentDataProperty: "contentSchema", rootData, dynamicAnchors })) {
          vErrors = vErrors === null ? validate18.errors : vErrors.concat(validate18.errors);
          errors = vErrors.length;
        } else {
          var props1 = validate18.evaluated.props;
          if (props0 !== true && props1 !== void 0) {
            if (props1 === true) {
              props0 = true;
            } else {
              props0 = props0 || {};
              Object.assign(props0, props1);
            }
          }
          var items1 = validate18.evaluated.items;
          if (items0 !== true && items1 !== void 0) {
            items0 = items1 === true ? true : items0 > items1 ? items0 : items1;
          }
        }
      }
    }
  }
  validate18.errors = vErrors;
  return errors === 0;
}
validate18.evaluated = { "props": { "contentEncoding": true, "contentMediaType": true, "contentSchema": true }, "dynamicProps": false, "dynamicItems": false };
function validate0(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  ;
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate0.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!(data && typeof data == "object" && !Array.isArray(data)) && typeof data !== "boolean") {
    const err0 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: schema0.type }, message: "must be object,boolean" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (!dynamicAnchors.meta) {
    dynamicAnchors.meta = validate0;
  }
  if (!validate1(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate1.errors : vErrors.concat(validate1.errors);
    errors = vErrors.length;
  }
  if (!validate3(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate3.errors : vErrors.concat(validate3.errors);
    errors = vErrors.length;
  }
  if (!validate10(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate10.errors : vErrors.concat(validate10.errors);
    errors = vErrors.length;
  }
  if (!validate12(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate12.errors : vErrors.concat(validate12.errors);
    errors = vErrors.length;
  }
  if (!validate14(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate14.errors : vErrors.concat(validate14.errors);
    errors = vErrors.length;
  }
  if (!validate16(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate16.errors : vErrors.concat(validate16.errors);
    errors = vErrors.length;
  }
  if (!validate18(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate18.errors : vErrors.concat(validate18.errors);
    errors = vErrors.length;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.definitions !== void 0) {
      let data0 = data.definitions;
      if (data0 && typeof data0 == "object" && !Array.isArray(data0)) {
        for (const key0 in data0) {
          let data1 = data0[key0];
          let _v0 = dynamicAnchors.meta;
          if (_v0) {
            if (!_v0(data1, { instancePath: instancePath + "/definitions/" + key0.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data0, parentDataProperty: key0, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? _v0.errors : vErrors.concat(_v0.errors);
              errors = vErrors.length;
            } else {
              var props0 = _v0.evaluated.props;
              var items0 = _v0.evaluated.items;
            }
          } else {
            if (!validate0(data1, { instancePath: instancePath + "/definitions/" + key0.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data0, parentDataProperty: key0, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? validate0.errors : vErrors.concat(validate0.errors);
              errors = vErrors.length;
            } else {
              var props1 = validate0.evaluated.props;
              if (props0 !== true && props1 !== void 0) {
                if (props1 === true) {
                  props0 = true;
                } else {
                  props0 = props0 || {};
                  Object.assign(props0, props1);
                }
              }
              var items1 = validate0.evaluated.items;
              if (items0 !== true && items1 !== void 0) {
                items0 = items1 === true ? true : items0 > items1 ? items0 : items1;
              }
            }
          }
        }
      } else {
        const err1 = { instancePath: instancePath + "/definitions", schemaPath: "#/properties/definitions/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
    }
    if (data.dependencies !== void 0) {
      let data2 = data.dependencies;
      if (data2 && typeof data2 == "object" && !Array.isArray(data2)) {
        for (const key1 in data2) {
          let data3 = data2[key1];
          const _errs19 = errors;
          let valid4 = false;
          const _errs20 = errors;
          let _v1 = dynamicAnchors.meta;
          if (_v1) {
            if (!_v1(data3, { instancePath: instancePath + "/dependencies/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data2, parentDataProperty: key1, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? _v1.errors : vErrors.concat(_v1.errors);
              errors = vErrors.length;
            } else {
              var props2 = _v1.evaluated.props;
              var items2 = _v1.evaluated.items;
            }
          } else {
            if (!validate0(data3, { instancePath: instancePath + "/dependencies/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data2, parentDataProperty: key1, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? validate0.errors : vErrors.concat(validate0.errors);
              errors = vErrors.length;
            } else {
              var props3 = validate0.evaluated.props;
              if (props2 !== true && props3 !== void 0) {
                if (props3 === true) {
                  props2 = true;
                } else {
                  props2 = props2 || {};
                  Object.assign(props2, props3);
                }
              }
              var items3 = validate0.evaluated.items;
              if (items2 !== true && items3 !== void 0) {
                items2 = items3 === true ? true : items2 > items3 ? items2 : items3;
              }
            }
          }
          var _valid0 = _errs20 === errors;
          valid4 = valid4 || _valid0;
          const _errs21 = errors;
          if (Array.isArray(data3)) {
            const len0 = data3.length;
            for (let i0 = 0; i0 < len0; i0++) {
              if (typeof data3[i0] !== "string") {
                const err2 = { instancePath: instancePath + "/dependencies/" + key1.replace(/~/g, "~0").replace(/\//g, "~1") + "/" + i0, schemaPath: "meta/validation#/$defs/stringArray/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err2];
                } else {
                  vErrors.push(err2);
                }
                errors++;
              }
            }
            let i1 = data3.length;
            let j0;
            if (i1 > 1) {
              const indices0 = {};
              for (; i1--; ) {
                let item0 = data3[i1];
                if (typeof item0 !== "string") {
                  continue;
                }
                if (typeof indices0[item0] == "number") {
                  j0 = indices0[item0];
                  const err3 = { instancePath: instancePath + "/dependencies/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "meta/validation#/$defs/stringArray/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                  if (vErrors === null) {
                    vErrors = [err3];
                  } else {
                    vErrors.push(err3);
                  }
                  errors++;
                  break;
                }
                indices0[item0] = i1;
              }
            }
          } else {
            const err4 = { instancePath: instancePath + "/dependencies/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "meta/validation#/$defs/stringArray/type", keyword: "type", params: { type: "array" }, message: "must be array" };
            if (vErrors === null) {
              vErrors = [err4];
            } else {
              vErrors.push(err4);
            }
            errors++;
          }
          var _valid0 = _errs21 === errors;
          valid4 = valid4 || _valid0;
          if (_valid0) {
            if (items2 !== true) {
              items2 = true;
            }
          }
          if (!valid4) {
            const err5 = { instancePath: instancePath + "/dependencies/" + key1.replace(/~/g, "~0").replace(/\//g, "~1"), schemaPath: "#/properties/dependencies/additionalProperties/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
            if (vErrors === null) {
              vErrors = [err5];
            } else {
              vErrors.push(err5);
            }
            errors++;
          } else {
            errors = _errs19;
            if (vErrors !== null) {
              if (_errs19) {
                vErrors.length = _errs19;
              } else {
                vErrors = null;
              }
            }
          }
        }
      } else {
        const err6 = { instancePath: instancePath + "/dependencies", schemaPath: "#/properties/dependencies/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.$recursiveAnchor !== void 0) {
      let data5 = data.$recursiveAnchor;
      if (typeof data5 === "string") {
        if (!pattern1.test(data5)) {
          const err7 = { instancePath: instancePath + "/$recursiveAnchor", schemaPath: "meta/core#/$defs/anchorString/pattern", keyword: "pattern", params: { pattern: "^[A-Za-z_][-A-Za-z0-9._]*$" }, message: 'must match pattern "^[A-Za-z_][-A-Za-z0-9._]*$"' };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
      } else {
        const err8 = { instancePath: instancePath + "/$recursiveAnchor", schemaPath: "meta/core#/$defs/anchorString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      }
    }
    if (data.$recursiveRef !== void 0) {
      if (!(typeof data.$recursiveRef === "string")) {
        const err9 = { instancePath: instancePath + "/$recursiveRef", schemaPath: "meta/core#/$defs/uriReferenceString/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
  }
  validate0.errors = vErrors;
  return errors === 0;
}
validate0.evaluated = { "props": { "definitions": true, "dependencies": true, "$recursiveAnchor": true, "$recursiveRef": true, "contentEncoding": true, "contentMediaType": true, "contentSchema": true, "format": true, "title": true, "description": true, "default": true, "deprecated": true, "readOnly": true, "writeOnly": true, "examples": true, "type": true, "const": true, "enum": true, "multipleOf": true, "maximum": true, "exclusiveMaximum": true, "minimum": true, "exclusiveMinimum": true, "maxLength": true, "minLength": true, "pattern": true, "maxItems": true, "minItems": true, "uniqueItems": true, "maxContains": true, "minContains": true, "maxProperties": true, "minProperties": true, "required": true, "dependentRequired": true, "unevaluatedItems": true, "unevaluatedProperties": true, "prefixItems": true, "items": true, "contains": true, "additionalProperties": true, "properties": true, "patternProperties": true, "dependentSchemas": true, "propertyNames": true, "if": true, "then": true, "else": true, "allOf": true, "anyOf": true, "oneOf": true, "not": true, "$id": true, "$schema": true, "$ref": true, "$anchor": true, "$dynamicRef": true, "$dynamicAnchor": true, "$vocabulary": true, "$comment": true, "$defs": true }, "dynamicProps": false, "dynamicItems": false };
function validate22(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate22.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (!validate0(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate0.errors : vErrors.concat(validate0.errors);
    errors = vErrors.length;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.$schema !== void 0) {
      let data0 = data.$schema;
      if (!(data0 === "https://json-schema.org/draft/2020-12/schema" || data0 === "http://json-schema.org/draft-07/schema#" || data0 === "http://json-schema.org/draft-07/schema")) {
        const err0 = { instancePath: instancePath + "/$schema", schemaPath: "#/properties/%24schema/enum", keyword: "enum", params: { allowedValues: schema34.properties.$schema.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err0];
        } else {
          vErrors.push(err0);
        }
        errors++;
      }
    }
  } else {
    const err1 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err1];
    } else {
      vErrors.push(err1);
    }
    errors++;
  }
  validate22.errors = vErrors;
  return errors === 0;
}
validate22.evaluated = { "props": { "$schema": true, "definitions": true, "dependencies": true, "$recursiveAnchor": true, "$recursiveRef": true, "contentEncoding": true, "contentMediaType": true, "contentSchema": true, "format": true, "title": true, "description": true, "default": true, "deprecated": true, "readOnly": true, "writeOnly": true, "examples": true, "type": true, "const": true, "enum": true, "multipleOf": true, "maximum": true, "exclusiveMaximum": true, "minimum": true, "exclusiveMinimum": true, "maxLength": true, "minLength": true, "pattern": true, "maxItems": true, "minItems": true, "uniqueItems": true, "maxContains": true, "minContains": true, "maxProperties": true, "minProperties": true, "required": true, "dependentRequired": true, "unevaluatedItems": true, "unevaluatedProperties": true, "prefixItems": true, "items": true, "contains": true, "additionalProperties": true, "properties": true, "patternProperties": true, "dependentSchemas": true, "propertyNames": true, "if": true, "then": true, "else": true, "allOf": true, "anyOf": true, "oneOf": true, "not": true, "$id": true, "$ref": true, "$anchor": true, "$dynamicRef": true, "$dynamicAnchor": true, "$vocabulary": true, "$comment": true, "$defs": true }, "dynamicProps": false, "dynamicItems": false };
function validate21(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate21.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs2 = errors;
  let valid1 = true;
  const _errs3 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing0;
    if (data.deliver === void 0 && (missing0 = "deliver")) {
      const err0 = {};
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
  }
  var _valid0 = _errs3 === errors;
  errors = _errs2;
  if (vErrors !== null) {
    if (_errs2) {
      vErrors.length = _errs2;
    } else {
      vErrors = null;
    }
  }
  if (_valid0) {
    const _errs4 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.detach === void 0) {
        const err1 = { instancePath, schemaPath: "#/allOf/0/then/required", keyword: "required", params: { missingProperty: "detach" }, message: "must have required property 'detach'" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
      if (data.detach !== void 0) {
        if (true !== data.detach) {
          const err2 = { instancePath: instancePath + "/detach", schemaPath: "#/allOf/0/then/properties/detach/const", keyword: "const", params: { allowedValue: true }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
      }
    }
    var _valid0 = _errs4 === errors;
    valid1 = _valid0;
    if (valid1) {
      var props0 = {};
      props0.detach = true;
    }
  }
  if (!valid1) {
    const err3 = { instancePath, schemaPath: "#/allOf/0/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err3];
    } else {
      vErrors.push(err3);
    }
    errors++;
  }
  const _errs7 = errors;
  let valid3 = true;
  const _errs8 = errors;
  const _errs9 = errors;
  let valid4 = false;
  const _errs10 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing1;
    if (data.task === void 0 && (missing1 = "task")) {
      const err4 = {};
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
  }
  var _valid2 = _errs10 === errors;
  valid4 = valid4 || _valid2;
  const _errs11 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing2;
    if (data.each === void 0 && (missing2 = "each")) {
      const err5 = {};
      if (vErrors === null) {
        vErrors = [err5];
      } else {
        vErrors.push(err5);
      }
      errors++;
    }
  }
  var _valid2 = _errs11 === errors;
  valid4 = valid4 || _valid2;
  if (!valid4) {
    const err6 = {};
    if (vErrors === null) {
      vErrors = [err6];
    } else {
      vErrors.push(err6);
    }
    errors++;
  } else {
    errors = _errs9;
    if (vErrors !== null) {
      if (_errs9) {
        vErrors.length = _errs9;
      } else {
        vErrors = null;
      }
    }
  }
  var _valid1 = _errs8 === errors;
  errors = _errs7;
  if (vErrors !== null) {
    if (_errs7) {
      vErrors.length = _errs7;
    } else {
      vErrors = null;
    }
  }
  if (_valid1) {
    const _errs12 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.launch === void 0) {
        const err7 = { instancePath, schemaPath: "#/allOf/1/then/required", keyword: "required", params: { missingProperty: "launch" }, message: "must have required property 'launch'" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    var _valid1 = _errs12 === errors;
    valid3 = _valid1;
  }
  if (!valid3) {
    const err8 = { instancePath, schemaPath: "#/allOf/1/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err8];
    } else {
      vErrors.push(err8);
    }
    errors++;
  }
  const _errs14 = errors;
  let valid5 = true;
  const _errs15 = errors;
  const _errs16 = errors;
  let valid6 = false;
  const _errs17 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing3;
    if (data.max_concurrent === void 0 && (missing3 = "max_concurrent")) {
      const err9 = {};
      if (vErrors === null) {
        vErrors = [err9];
      } else {
        vErrors.push(err9);
      }
      errors++;
    }
  }
  var _valid4 = _errs17 === errors;
  valid6 = valid6 || _valid4;
  const _errs18 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing4;
    if (data.join === void 0 && (missing4 = "join")) {
      const err10 = {};
      if (vErrors === null) {
        vErrors = [err10];
      } else {
        vErrors.push(err10);
      }
      errors++;
    }
  }
  var _valid4 = _errs18 === errors;
  valid6 = valid6 || _valid4;
  if (!valid6) {
    const err11 = {};
    if (vErrors === null) {
      vErrors = [err11];
    } else {
      vErrors.push(err11);
    }
    errors++;
  } else {
    errors = _errs16;
    if (vErrors !== null) {
      if (_errs16) {
        vErrors.length = _errs16;
      } else {
        vErrors = null;
      }
    }
  }
  var _valid3 = _errs15 === errors;
  errors = _errs14;
  if (vErrors !== null) {
    if (_errs14) {
      vErrors.length = _errs14;
    } else {
      vErrors = null;
    }
  }
  if (_valid3) {
    const _errs19 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.each === void 0) {
        const err12 = { instancePath, schemaPath: "#/allOf/2/then/required", keyword: "required", params: { missingProperty: "each" }, message: "must have required property 'each'" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
    }
    var _valid3 = _errs19 === errors;
    valid5 = _valid3;
  }
  if (!valid5) {
    const err13 = { instancePath, schemaPath: "#/allOf/2/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err13];
    } else {
      vErrors.push(err13);
    }
    errors++;
  }
  const _errs21 = errors;
  let valid7 = true;
  const _errs22 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing5;
    if (data.each === void 0 && (missing5 = "each")) {
      const err14 = {};
      if (vErrors === null) {
        vErrors = [err14];
      } else {
        vErrors.push(err14);
      }
      errors++;
    }
  }
  var _valid5 = _errs22 === errors;
  errors = _errs21;
  if (vErrors !== null) {
    if (_errs21) {
      vErrors.length = _errs21;
    } else {
      vErrors = null;
    }
  }
  if (_valid5) {
    const _errs23 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.join === void 0) {
        const err15 = { instancePath, schemaPath: "#/allOf/3/then/required", keyword: "required", params: { missingProperty: "join" }, message: "must have required property 'join'" };
        if (vErrors === null) {
          vErrors = [err15];
        } else {
          vErrors.push(err15);
        }
        errors++;
      }
    }
    var _valid5 = _errs23 === errors;
    valid7 = _valid5;
  }
  if (!valid7) {
    const err16 = { instancePath, schemaPath: "#/allOf/3/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err16];
    } else {
      vErrors.push(err16);
    }
    errors++;
  }
  const _errs25 = errors;
  let valid8 = true;
  const _errs26 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing6;
    if (data.launch === void 0 && (missing6 = "launch")) {
      const err17 = {};
      if (vErrors === null) {
        vErrors = [err17];
      } else {
        vErrors.push(err17);
      }
      errors++;
    }
  }
  var _valid6 = _errs26 === errors;
  errors = _errs25;
  if (vErrors !== null) {
    if (_errs25) {
      vErrors.length = _errs25;
    } else {
      vErrors = null;
    }
  }
  if (_valid6) {
    const _errs27 = errors;
    const _errs28 = errors;
    const _errs29 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      let missing7;
      if (data.detach === void 0 && (missing7 = "detach")) {
        const err18 = {};
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
    }
    var valid9 = _errs29 === errors;
    if (valid9) {
      const err19 = { instancePath, schemaPath: "#/allOf/4/then/not", keyword: "not", params: {}, message: "must NOT be valid" };
      if (vErrors === null) {
        vErrors = [err19];
      } else {
        vErrors.push(err19);
      }
      errors++;
    } else {
      errors = _errs28;
      if (vErrors !== null) {
        if (_errs28) {
          vErrors.length = _errs28;
        } else {
          vErrors = null;
        }
      }
    }
    var _valid6 = _errs27 === errors;
    valid8 = _valid6;
  }
  if (!valid8) {
    const err20 = { instancePath, schemaPath: "#/allOf/4/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err20];
    } else {
      vErrors.push(err20);
    }
    errors++;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.description === void 0) {
      const err21 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "description" }, message: "must have required property 'description'" };
      if (vErrors === null) {
        vErrors = [err21];
      } else {
        vErrors.push(err21);
      }
      errors++;
    }
    if (data.input === void 0) {
      const err22 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "input" }, message: "must have required property 'input'" };
      if (vErrors === null) {
        vErrors = [err22];
      } else {
        vErrors.push(err22);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!func1.call(schema33.properties, key0)) {
        const err23 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err23];
        } else {
          vErrors.push(err23);
        }
        errors++;
      }
    }
    if (data.description !== void 0) {
      if (typeof data.description !== "string") {
        const err24 = { instancePath: instancePath + "/description", schemaPath: "#/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err24];
        } else {
          vErrors.push(err24);
        }
        errors++;
      }
    }
    if (data.input !== void 0) {
      if (!validate22(data.input, { instancePath: instancePath + "/input", parentData: data, parentDataProperty: "input", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate22.errors : vErrors.concat(validate22.errors);
        errors = vErrors.length;
      }
    }
    if (data.output !== void 0) {
      if (!validate22(data.output, { instancePath: instancePath + "/output", parentData: data, parentDataProperty: "output", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate22.errors : vErrors.concat(validate22.errors);
        errors = vErrors.length;
      }
    }
    if (data.check_arguments !== void 0) {
      let data4 = data.check_arguments;
      if (!(data4 === "schema" || data4 === "required" || data4 === "none")) {
        const err25 = { instancePath: instancePath + "/check_arguments", schemaPath: "#/$defs/check_arguments/enum", keyword: "enum", params: { allowedValues: schema35.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err25];
        } else {
          vErrors.push(err25);
        }
        errors++;
      }
    }
    if (data.aliases !== void 0) {
      let data5 = data.aliases;
      if (Array.isArray(data5)) {
        if (data5.length < 1) {
          const err26 = { instancePath: instancePath + "/aliases", schemaPath: "#/properties/aliases/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err26];
          } else {
            vErrors.push(err26);
          }
          errors++;
        }
        const len0 = data5.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data6 = data5[i0];
          if (typeof data6 === "string") {
            if (func2(data6) < 1) {
              const err27 = { instancePath: instancePath + "/aliases/" + i0, schemaPath: "#/properties/aliases/items/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
              if (vErrors === null) {
                vErrors = [err27];
              } else {
                vErrors.push(err27);
              }
              errors++;
            }
          } else {
            const err28 = { instancePath: instancePath + "/aliases/" + i0, schemaPath: "#/properties/aliases/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err28];
            } else {
              vErrors.push(err28);
            }
            errors++;
          }
        }
        let i1 = data5.length;
        let j0;
        if (i1 > 1) {
          const indices0 = {};
          for (; i1--; ) {
            let item0 = data5[i1];
            if (typeof item0 !== "string") {
              continue;
            }
            if (typeof indices0[item0] == "number") {
              j0 = indices0[item0];
              const err29 = { instancePath: instancePath + "/aliases", schemaPath: "#/properties/aliases/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
              if (vErrors === null) {
                vErrors = [err29];
              } else {
                vErrors.push(err29);
              }
              errors++;
              break;
            }
            indices0[item0] = i1;
          }
        }
      } else {
        const err30 = { instancePath: instancePath + "/aliases", schemaPath: "#/properties/aliases/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err30];
        } else {
          vErrors.push(err30);
        }
        errors++;
      }
    }
    if (data.offered !== void 0) {
      let data7 = data.offered;
      if (typeof data7 !== "boolean" && typeof data7 !== "string") {
        const err31 = { instancePath: instancePath + "/offered", schemaPath: "#/properties/offered/type", keyword: "type", params: { type: schema33.properties.offered.type }, message: "must be boolean,string" };
        if (vErrors === null) {
          vErrors = [err31];
        } else {
          vErrors.push(err31);
        }
        errors++;
      }
    }
    if (data.detach !== void 0) {
      if (typeof data.detach !== "boolean") {
        const err32 = { instancePath: instancePath + "/detach", schemaPath: "#/properties/detach/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err32];
        } else {
          vErrors.push(err32);
        }
        errors++;
      }
    }
    if (data.deliver !== void 0) {
      let data9 = data.deliver;
      if (!(data9 === "next_turn" || data9 === "pending")) {
        const err33 = { instancePath: instancePath + "/deliver", schemaPath: "#/properties/deliver/enum", keyword: "enum", params: { allowedValues: schema33.properties.deliver.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err33];
        } else {
          vErrors.push(err33);
        }
        errors++;
      }
    }
    if (data.max_per_reply !== void 0) {
      let data10 = data.max_per_reply;
      if (!(typeof data10 == "number" && (!(data10 % 1) && !isNaN(data10)))) {
        const err34 = { instancePath: instancePath + "/max_per_reply", schemaPath: "#/properties/max_per_reply/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err34];
        } else {
          vErrors.push(err34);
        }
        errors++;
      }
      if (typeof data10 == "number") {
        if (data10 < 1 || isNaN(data10)) {
          const err35 = { instancePath: instancePath + "/max_per_reply", schemaPath: "#/properties/max_per_reply/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err35];
          } else {
            vErrors.push(err35);
          }
          errors++;
        }
      }
    }
    if (data.launch !== void 0) {
      let data11 = data.launch;
      if (!(data11 && typeof data11 == "object" && !Array.isArray(data11))) {
        const err36 = { instancePath: instancePath + "/launch", schemaPath: "#/properties/launch/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err36];
        } else {
          vErrors.push(err36);
        }
        errors++;
      }
    }
    if (data.task !== void 0) {
      if (typeof data.task !== "string") {
        const err37 = { instancePath: instancePath + "/task", schemaPath: "#/properties/task/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err37];
        } else {
          vErrors.push(err37);
        }
        errors++;
      }
    }
    if (data.each !== void 0) {
      if (typeof data.each !== "string") {
        const err38 = { instancePath: instancePath + "/each", schemaPath: "#/properties/each/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err38];
        } else {
          vErrors.push(err38);
        }
        errors++;
      }
    }
    if (data.max_concurrent !== void 0) {
      let data14 = data.max_concurrent;
      if (!(typeof data14 == "number" && (!(data14 % 1) && !isNaN(data14)))) {
        const err39 = { instancePath: instancePath + "/max_concurrent", schemaPath: "#/properties/max_concurrent/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err39];
        } else {
          vErrors.push(err39);
        }
        errors++;
      }
      if (typeof data14 == "number") {
        if (data14 < 1 || isNaN(data14)) {
          const err40 = { instancePath: instancePath + "/max_concurrent", schemaPath: "#/properties/max_concurrent/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err40];
          } else {
            vErrors.push(err40);
          }
          errors++;
        }
      }
    }
    if (data.join !== void 0) {
      let data15 = data.join;
      const _errs58 = errors;
      let valid16 = false;
      const _errs59 = errors;
      if (!(data15 === "all_allow" || data15 === "any_allow" || data15 === "majority" || data15 === "collect")) {
        const err41 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/0/enum", keyword: "enum", params: { allowedValues: schema36.anyOf[0].enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err41];
        } else {
          vErrors.push(err41);
        }
        errors++;
      }
      var _valid7 = _errs59 === errors;
      valid16 = valid16 || _valid7;
      const _errs60 = errors;
      if (data15 && typeof data15 == "object" && !Array.isArray(data15)) {
        if (data15.quorum === void 0) {
          const err42 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/1/required", keyword: "required", params: { missingProperty: "quorum" }, message: "must have required property 'quorum'" };
          if (vErrors === null) {
            vErrors = [err42];
          } else {
            vErrors.push(err42);
          }
          errors++;
        }
        for (const key1 in data15) {
          if (!(key1 === "quorum")) {
            const err43 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err43];
            } else {
              vErrors.push(err43);
            }
            errors++;
          }
        }
        if (data15.quorum !== void 0) {
          let data16 = data15.quorum;
          if (!(typeof data16 == "number" && (!(data16 % 1) && !isNaN(data16)))) {
            const err44 = { instancePath: instancePath + "/join/quorum", schemaPath: "#/$defs/join/anyOf/1/properties/quorum/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err44];
            } else {
              vErrors.push(err44);
            }
            errors++;
          }
          if (typeof data16 == "number") {
            if (data16 < 1 || isNaN(data16)) {
              const err45 = { instancePath: instancePath + "/join/quorum", schemaPath: "#/$defs/join/anyOf/1/properties/quorum/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
              if (vErrors === null) {
                vErrors = [err45];
              } else {
                vErrors.push(err45);
              }
              errors++;
            }
          }
        }
      } else {
        const err46 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err46];
        } else {
          vErrors.push(err46);
        }
        errors++;
      }
      var _valid7 = _errs60 === errors;
      valid16 = valid16 || _valid7;
      if (_valid7) {
        var props1 = true;
      }
      const _errs65 = errors;
      if (data15 && typeof data15 == "object" && !Array.isArray(data15)) {
        if (data15.launch === void 0) {
          const err47 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/2/required", keyword: "required", params: { missingProperty: "launch" }, message: "must have required property 'launch'" };
          if (vErrors === null) {
            vErrors = [err47];
          } else {
            vErrors.push(err47);
          }
          errors++;
        }
        for (const key2 in data15) {
          if (!(key2 === "launch")) {
            const err48 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/2/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err48];
            } else {
              vErrors.push(err48);
            }
            errors++;
          }
        }
        if (data15.launch !== void 0) {
          let data17 = data15.launch;
          if (!(data17 && typeof data17 == "object" && !Array.isArray(data17))) {
            const err49 = { instancePath: instancePath + "/join/launch", schemaPath: "#/$defs/join/anyOf/2/properties/launch/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err49];
            } else {
              vErrors.push(err49);
            }
            errors++;
          }
        }
      } else {
        const err50 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/2/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err50];
        } else {
          vErrors.push(err50);
        }
        errors++;
      }
      var _valid7 = _errs65 === errors;
      valid16 = valid16 || _valid7;
      if (_valid7) {
        if (props1 !== true) {
          props1 = true;
        }
      }
      if (!valid16) {
        const err51 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err51];
        } else {
          vErrors.push(err51);
        }
        errors++;
      } else {
        errors = _errs58;
        if (vErrors !== null) {
          if (_errs58) {
            vErrors.length = _errs58;
          } else {
            vErrors = null;
          }
        }
      }
    }
  } else {
    const err52 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err52];
    } else {
      vErrors.push(err52);
    }
    errors++;
  }
  validate21.errors = vErrors;
  return errors === 0;
}
validate21.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema39 = { "type": "object", "additionalProperties": false, "properties": { "description": { "type": "string" }, "input": { "$ref": "#/$defs/schema" }, "detach": { "type": "boolean" }, "deliver": { "enum": ["next_turn", "pending"] }, "history": { "$ref": "#/$defs/history" }, "launch": { "type": "object" }, "task": { "type": "string" }, "each": { "type": "string" }, "max_concurrent": { "type": "integer", "minimum": 1 }, "join": { "$ref": "#/$defs/join" } }, "allOf": [{ "if": { "required": ["deliver"] }, "then": { "required": ["detach"], "properties": { "detach": { "const": true } } } }, { "if": { "anyOf": [{ "required": ["task"] }, { "required": ["each"] }] }, "then": { "required": ["launch"] } }, { "if": { "anyOf": [{ "required": ["max_concurrent"] }, { "required": ["join"] }] }, "then": { "required": ["each"] } }, { "if": { "required": ["each"] }, "then": { "required": ["join"] } }, { "if": { "required": ["launch"] }, "then": { "not": { "required": ["detach"] } } }] };
function validate27(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate27.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs2 = errors;
  let valid1 = true;
  const _errs3 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing0;
    if (data.deliver === void 0 && (missing0 = "deliver")) {
      const err0 = {};
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
  }
  var _valid0 = _errs3 === errors;
  errors = _errs2;
  if (vErrors !== null) {
    if (_errs2) {
      vErrors.length = _errs2;
    } else {
      vErrors = null;
    }
  }
  if (_valid0) {
    const _errs4 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.detach === void 0) {
        const err1 = { instancePath, schemaPath: "#/allOf/0/then/required", keyword: "required", params: { missingProperty: "detach" }, message: "must have required property 'detach'" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
      if (data.detach !== void 0) {
        if (true !== data.detach) {
          const err2 = { instancePath: instancePath + "/detach", schemaPath: "#/allOf/0/then/properties/detach/const", keyword: "const", params: { allowedValue: true }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
      }
    }
    var _valid0 = _errs4 === errors;
    valid1 = _valid0;
    if (valid1) {
      var props0 = {};
      props0.detach = true;
    }
  }
  if (!valid1) {
    const err3 = { instancePath, schemaPath: "#/allOf/0/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err3];
    } else {
      vErrors.push(err3);
    }
    errors++;
  }
  const _errs7 = errors;
  let valid3 = true;
  const _errs8 = errors;
  const _errs9 = errors;
  let valid4 = false;
  const _errs10 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing1;
    if (data.task === void 0 && (missing1 = "task")) {
      const err4 = {};
      if (vErrors === null) {
        vErrors = [err4];
      } else {
        vErrors.push(err4);
      }
      errors++;
    }
  }
  var _valid2 = _errs10 === errors;
  valid4 = valid4 || _valid2;
  const _errs11 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing2;
    if (data.each === void 0 && (missing2 = "each")) {
      const err5 = {};
      if (vErrors === null) {
        vErrors = [err5];
      } else {
        vErrors.push(err5);
      }
      errors++;
    }
  }
  var _valid2 = _errs11 === errors;
  valid4 = valid4 || _valid2;
  if (!valid4) {
    const err6 = {};
    if (vErrors === null) {
      vErrors = [err6];
    } else {
      vErrors.push(err6);
    }
    errors++;
  } else {
    errors = _errs9;
    if (vErrors !== null) {
      if (_errs9) {
        vErrors.length = _errs9;
      } else {
        vErrors = null;
      }
    }
  }
  var _valid1 = _errs8 === errors;
  errors = _errs7;
  if (vErrors !== null) {
    if (_errs7) {
      vErrors.length = _errs7;
    } else {
      vErrors = null;
    }
  }
  if (_valid1) {
    const _errs12 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.launch === void 0) {
        const err7 = { instancePath, schemaPath: "#/allOf/1/then/required", keyword: "required", params: { missingProperty: "launch" }, message: "must have required property 'launch'" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    var _valid1 = _errs12 === errors;
    valid3 = _valid1;
  }
  if (!valid3) {
    const err8 = { instancePath, schemaPath: "#/allOf/1/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err8];
    } else {
      vErrors.push(err8);
    }
    errors++;
  }
  const _errs14 = errors;
  let valid5 = true;
  const _errs15 = errors;
  const _errs16 = errors;
  let valid6 = false;
  const _errs17 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing3;
    if (data.max_concurrent === void 0 && (missing3 = "max_concurrent")) {
      const err9 = {};
      if (vErrors === null) {
        vErrors = [err9];
      } else {
        vErrors.push(err9);
      }
      errors++;
    }
  }
  var _valid4 = _errs17 === errors;
  valid6 = valid6 || _valid4;
  const _errs18 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing4;
    if (data.join === void 0 && (missing4 = "join")) {
      const err10 = {};
      if (vErrors === null) {
        vErrors = [err10];
      } else {
        vErrors.push(err10);
      }
      errors++;
    }
  }
  var _valid4 = _errs18 === errors;
  valid6 = valid6 || _valid4;
  if (!valid6) {
    const err11 = {};
    if (vErrors === null) {
      vErrors = [err11];
    } else {
      vErrors.push(err11);
    }
    errors++;
  } else {
    errors = _errs16;
    if (vErrors !== null) {
      if (_errs16) {
        vErrors.length = _errs16;
      } else {
        vErrors = null;
      }
    }
  }
  var _valid3 = _errs15 === errors;
  errors = _errs14;
  if (vErrors !== null) {
    if (_errs14) {
      vErrors.length = _errs14;
    } else {
      vErrors = null;
    }
  }
  if (_valid3) {
    const _errs19 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.each === void 0) {
        const err12 = { instancePath, schemaPath: "#/allOf/2/then/required", keyword: "required", params: { missingProperty: "each" }, message: "must have required property 'each'" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
    }
    var _valid3 = _errs19 === errors;
    valid5 = _valid3;
  }
  if (!valid5) {
    const err13 = { instancePath, schemaPath: "#/allOf/2/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err13];
    } else {
      vErrors.push(err13);
    }
    errors++;
  }
  const _errs21 = errors;
  let valid7 = true;
  const _errs22 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing5;
    if (data.each === void 0 && (missing5 = "each")) {
      const err14 = {};
      if (vErrors === null) {
        vErrors = [err14];
      } else {
        vErrors.push(err14);
      }
      errors++;
    }
  }
  var _valid5 = _errs22 === errors;
  errors = _errs21;
  if (vErrors !== null) {
    if (_errs21) {
      vErrors.length = _errs21;
    } else {
      vErrors = null;
    }
  }
  if (_valid5) {
    const _errs23 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.join === void 0) {
        const err15 = { instancePath, schemaPath: "#/allOf/3/then/required", keyword: "required", params: { missingProperty: "join" }, message: "must have required property 'join'" };
        if (vErrors === null) {
          vErrors = [err15];
        } else {
          vErrors.push(err15);
        }
        errors++;
      }
    }
    var _valid5 = _errs23 === errors;
    valid7 = _valid5;
  }
  if (!valid7) {
    const err16 = { instancePath, schemaPath: "#/allOf/3/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err16];
    } else {
      vErrors.push(err16);
    }
    errors++;
  }
  const _errs25 = errors;
  let valid8 = true;
  const _errs26 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing6;
    if (data.launch === void 0 && (missing6 = "launch")) {
      const err17 = {};
      if (vErrors === null) {
        vErrors = [err17];
      } else {
        vErrors.push(err17);
      }
      errors++;
    }
  }
  var _valid6 = _errs26 === errors;
  errors = _errs25;
  if (vErrors !== null) {
    if (_errs25) {
      vErrors.length = _errs25;
    } else {
      vErrors = null;
    }
  }
  if (_valid6) {
    const _errs27 = errors;
    const _errs28 = errors;
    const _errs29 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      let missing7;
      if (data.detach === void 0 && (missing7 = "detach")) {
        const err18 = {};
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
    }
    var valid9 = _errs29 === errors;
    if (valid9) {
      const err19 = { instancePath, schemaPath: "#/allOf/4/then/not", keyword: "not", params: {}, message: "must NOT be valid" };
      if (vErrors === null) {
        vErrors = [err19];
      } else {
        vErrors.push(err19);
      }
      errors++;
    } else {
      errors = _errs28;
      if (vErrors !== null) {
        if (_errs28) {
          vErrors.length = _errs28;
        } else {
          vErrors = null;
        }
      }
    }
    var _valid6 = _errs27 === errors;
    valid8 = _valid6;
  }
  if (!valid8) {
    const err20 = { instancePath, schemaPath: "#/allOf/4/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err20];
    } else {
      vErrors.push(err20);
    }
    errors++;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    for (const key0 in data) {
      if (!func1.call(schema39.properties, key0)) {
        const err21 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err21];
        } else {
          vErrors.push(err21);
        }
        errors++;
      }
    }
    if (data.description !== void 0) {
      if (typeof data.description !== "string") {
        const err22 = { instancePath: instancePath + "/description", schemaPath: "#/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err22];
        } else {
          vErrors.push(err22);
        }
        errors++;
      }
    }
    if (data.input !== void 0) {
      if (!validate22(data.input, { instancePath: instancePath + "/input", parentData: data, parentDataProperty: "input", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate22.errors : vErrors.concat(validate22.errors);
        errors = vErrors.length;
      }
    }
    if (data.detach !== void 0) {
      if (typeof data.detach !== "boolean") {
        const err23 = { instancePath: instancePath + "/detach", schemaPath: "#/properties/detach/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err23];
        } else {
          vErrors.push(err23);
        }
        errors++;
      }
    }
    if (data.deliver !== void 0) {
      let data4 = data.deliver;
      if (!(data4 === "next_turn" || data4 === "pending")) {
        const err24 = { instancePath: instancePath + "/deliver", schemaPath: "#/properties/deliver/enum", keyword: "enum", params: { allowedValues: schema39.properties.deliver.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err24];
        } else {
          vErrors.push(err24);
        }
        errors++;
      }
    }
    if (data.history !== void 0) {
      let data5 = data.history;
      if (data5 && typeof data5 == "object" && !Array.isArray(data5)) {
        for (const key1 in data5) {
          if (!(key1 === "last" || key1 === "reasoning" || key1 === "strip" || key1 === "open_result" || key1 === "ack")) {
            const err25 = { instancePath: instancePath + "/history", schemaPath: "#/$defs/history/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err25];
            } else {
              vErrors.push(err25);
            }
            errors++;
          }
        }
        if (data5.last !== void 0) {
          let data6 = data5.last;
          if (!(typeof data6 == "number" && (!(data6 % 1) && !isNaN(data6)))) {
            const err26 = { instancePath: instancePath + "/history/last", schemaPath: "#/$defs/history/properties/last/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err26];
            } else {
              vErrors.push(err26);
            }
            errors++;
          }
          if (typeof data6 == "number") {
            if (data6 < 1 || isNaN(data6)) {
              const err27 = { instancePath: instancePath + "/history/last", schemaPath: "#/$defs/history/properties/last/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
              if (vErrors === null) {
                vErrors = [err27];
              } else {
                vErrors.push(err27);
              }
              errors++;
            }
          }
        }
        if (data5.reasoning !== void 0) {
          if (typeof data5.reasoning !== "boolean") {
            const err28 = { instancePath: instancePath + "/history/reasoning", schemaPath: "#/$defs/history/properties/reasoning/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
            if (vErrors === null) {
              vErrors = [err28];
            } else {
              vErrors.push(err28);
            }
            errors++;
          }
        }
        if (data5.strip !== void 0) {
          if (typeof data5.strip !== "string") {
            const err29 = { instancePath: instancePath + "/history/strip", schemaPath: "#/$defs/history/properties/strip/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err29];
            } else {
              vErrors.push(err29);
            }
            errors++;
          }
        }
        if (data5.open_result !== void 0) {
          if (typeof data5.open_result !== "string") {
            const err30 = { instancePath: instancePath + "/history/open_result", schemaPath: "#/$defs/history/properties/open_result/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err30];
            } else {
              vErrors.push(err30);
            }
            errors++;
          }
        }
        if (data5.ack !== void 0) {
          if (typeof data5.ack !== "string") {
            const err31 = { instancePath: instancePath + "/history/ack", schemaPath: "#/$defs/history/properties/ack/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err31];
            } else {
              vErrors.push(err31);
            }
            errors++;
          }
        }
      } else {
        const err32 = { instancePath: instancePath + "/history", schemaPath: "#/$defs/history/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err32];
        } else {
          vErrors.push(err32);
        }
        errors++;
      }
    }
    if (data.launch !== void 0) {
      let data11 = data.launch;
      if (!(data11 && typeof data11 == "object" && !Array.isArray(data11))) {
        const err33 = { instancePath: instancePath + "/launch", schemaPath: "#/properties/launch/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err33];
        } else {
          vErrors.push(err33);
        }
        errors++;
      }
    }
    if (data.task !== void 0) {
      if (typeof data.task !== "string") {
        const err34 = { instancePath: instancePath + "/task", schemaPath: "#/properties/task/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err34];
        } else {
          vErrors.push(err34);
        }
        errors++;
      }
    }
    if (data.each !== void 0) {
      if (typeof data.each !== "string") {
        const err35 = { instancePath: instancePath + "/each", schemaPath: "#/properties/each/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err35];
        } else {
          vErrors.push(err35);
        }
        errors++;
      }
    }
    if (data.max_concurrent !== void 0) {
      let data14 = data.max_concurrent;
      if (!(typeof data14 == "number" && (!(data14 % 1) && !isNaN(data14)))) {
        const err36 = { instancePath: instancePath + "/max_concurrent", schemaPath: "#/properties/max_concurrent/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err36];
        } else {
          vErrors.push(err36);
        }
        errors++;
      }
      if (typeof data14 == "number") {
        if (data14 < 1 || isNaN(data14)) {
          const err37 = { instancePath: instancePath + "/max_concurrent", schemaPath: "#/properties/max_concurrent/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err37];
          } else {
            vErrors.push(err37);
          }
          errors++;
        }
      }
    }
    if (data.join !== void 0) {
      let data15 = data.join;
      const _errs61 = errors;
      let valid14 = false;
      const _errs62 = errors;
      if (!(data15 === "all_allow" || data15 === "any_allow" || data15 === "majority" || data15 === "collect")) {
        const err38 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/0/enum", keyword: "enum", params: { allowedValues: schema36.anyOf[0].enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err38];
        } else {
          vErrors.push(err38);
        }
        errors++;
      }
      var _valid7 = _errs62 === errors;
      valid14 = valid14 || _valid7;
      const _errs63 = errors;
      if (data15 && typeof data15 == "object" && !Array.isArray(data15)) {
        if (data15.quorum === void 0) {
          const err39 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/1/required", keyword: "required", params: { missingProperty: "quorum" }, message: "must have required property 'quorum'" };
          if (vErrors === null) {
            vErrors = [err39];
          } else {
            vErrors.push(err39);
          }
          errors++;
        }
        for (const key2 in data15) {
          if (!(key2 === "quorum")) {
            const err40 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err40];
            } else {
              vErrors.push(err40);
            }
            errors++;
          }
        }
        if (data15.quorum !== void 0) {
          let data16 = data15.quorum;
          if (!(typeof data16 == "number" && (!(data16 % 1) && !isNaN(data16)))) {
            const err41 = { instancePath: instancePath + "/join/quorum", schemaPath: "#/$defs/join/anyOf/1/properties/quorum/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err41];
            } else {
              vErrors.push(err41);
            }
            errors++;
          }
          if (typeof data16 == "number") {
            if (data16 < 1 || isNaN(data16)) {
              const err42 = { instancePath: instancePath + "/join/quorum", schemaPath: "#/$defs/join/anyOf/1/properties/quorum/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
              if (vErrors === null) {
                vErrors = [err42];
              } else {
                vErrors.push(err42);
              }
              errors++;
            }
          }
        }
      } else {
        const err43 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err43];
        } else {
          vErrors.push(err43);
        }
        errors++;
      }
      var _valid7 = _errs63 === errors;
      valid14 = valid14 || _valid7;
      if (_valid7) {
        var props1 = true;
      }
      const _errs68 = errors;
      if (data15 && typeof data15 == "object" && !Array.isArray(data15)) {
        if (data15.launch === void 0) {
          const err44 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/2/required", keyword: "required", params: { missingProperty: "launch" }, message: "must have required property 'launch'" };
          if (vErrors === null) {
            vErrors = [err44];
          } else {
            vErrors.push(err44);
          }
          errors++;
        }
        for (const key3 in data15) {
          if (!(key3 === "launch")) {
            const err45 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/2/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err45];
            } else {
              vErrors.push(err45);
            }
            errors++;
          }
        }
        if (data15.launch !== void 0) {
          let data17 = data15.launch;
          if (!(data17 && typeof data17 == "object" && !Array.isArray(data17))) {
            const err46 = { instancePath: instancePath + "/join/launch", schemaPath: "#/$defs/join/anyOf/2/properties/launch/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err46];
            } else {
              vErrors.push(err46);
            }
            errors++;
          }
        }
      } else {
        const err47 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf/2/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err47];
        } else {
          vErrors.push(err47);
        }
        errors++;
      }
      var _valid7 = _errs68 === errors;
      valid14 = valid14 || _valid7;
      if (_valid7) {
        if (props1 !== true) {
          props1 = true;
        }
      }
      if (!valid14) {
        const err48 = { instancePath: instancePath + "/join", schemaPath: "#/$defs/join/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err48];
        } else {
          vErrors.push(err48);
        }
        errors++;
      } else {
        errors = _errs61;
        if (vErrors !== null) {
          if (_errs61) {
            vErrors.length = _errs61;
          } else {
            vErrors = null;
          }
        }
      }
    }
  } else {
    const err49 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err49];
    } else {
      vErrors.push(err49);
    }
    errors++;
  }
  validate27.errors = vErrors;
  return errors === 0;
}
validate27.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema42 = { "type": "object", "required": ["id", "on", "run"], "additionalProperties": false, "properties": { "id": { "type": "string", "pattern": "^[a-zA-Z0-9_.-]{1,64}$" }, "on": { "enum": ["session_start", "user_prompt", "pre_request", "post_response", "pre_check", "pre_tool", "post_tool", "stop", "interrupt"] }, "match": { "anyOf": [{ "const": "*" }, { "$ref": "#/$defs/id" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/id" } }] }, "run": { "$ref": "#/$defs/id" }, "with": { "type": "object" }, "on_failure": { "enum": ["end", "skip"] }, "refresh": { "const": "request" }, "when": { "$ref": "#/$defs/when" }, "cut": { "$ref": "#/$defs/cut" } }, "allOf": [{ "if": { "required": ["on"], "properties": { "on": { "enum": ["session_start", "user_prompt", "pre_request", "post_response", "stop"] } } }, "then": { "not": { "required": ["match"] } } }, { "if": { "required": ["on", "run"], "properties": { "on": { "enum": ["session_start"] }, "run": { "pattern": "^core_" } } }, "then": { "properties": { "run": { "const": "core_context" } } } }, { "if": { "required": ["on", "run"], "properties": { "on": { "const": "pre_request" }, "run": { "pattern": "^core_" } } }, "then": { "properties": { "run": { "enum": ["core_context", "core_end"] } } } }, { "if": { "required": ["on", "run"], "properties": { "on": { "const": "post_response" }, "run": { "pattern": "^core_" } } }, "then": { "properties": { "run": { "const": "core_end" } } } }, { "if": { "required": ["on"], "properties": { "on": { "enum": ["pre_check"] } } }, "then": { "properties": { "run": { "not": { "pattern": "^core_" } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_called_since" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["tool"], "additionalProperties": false, "properties": { "tool": { "anyOf": [{ "$ref": "#/$defs/id" }, { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "$ref": "#/$defs/id" } }] }, "since": { "anyOf": [{ "$ref": "#/$defs/id" }, { "const": "@turn" }] } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_last_result" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["tool", "path", "eq"], "additionalProperties": false, "properties": { "tool": { "$ref": "#/$defs/id" }, "path": { "type": "string" }, "eq": true } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_count" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["tool", "max"], "additionalProperties": false, "properties": { "tool": { "$ref": "#/$defs/id" }, "max": { "$ref": "#/$defs/count" } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_deny" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["text"], "additionalProperties": false, "properties": { "text": { "type": "string" } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_context" } } }, "then": { "required": ["with"], "properties": { "with": { "required": ["text"], "additionalProperties": false, "properties": { "text": { "type": "string" }, "wrap": { "type": "boolean" }, "message": { "$ref": "#/$defs/message" }, "role": { "enum": ["user", "developer", "system"] }, "join": { "type": "string" }, "lead": { "type": "boolean" }, "transient": { "enum": ["request", "until_tool"] }, "before": { "type": "boolean" }, "key": { "type": "string" } } } } } }, { "if": { "required": ["run", "on"], "properties": { "run": { "const": "core_context" }, "on": { "not": { "enum": ["user_prompt", "pre_request", "stop"] } } } }, "then": { "properties": { "with": { "not": { "required": ["wrap"] } } } } }, { "if": { "required": ["run", "on"], "properties": { "run": { "const": "core_context" }, "on": { "not": { "const": "session_start" } } } }, "then": { "properties": { "with": { "not": { "required": ["message"] } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_context" } } }, "then": { "properties": { "with": { "if": { "anyOf": [{ "required": ["role"] }, { "required": ["join"] }, { "required": ["lead"] }, { "required": ["transient"] }, { "required": ["before"] }] }, "then": { "required": ["wrap"], "properties": { "wrap": { "const": false } } } } } } }, { "if": { "required": ["refresh"] }, "then": { "required": ["on", "run", "with"], "properties": { "on": { "const": "session_start" }, "run": { "const": "core_context" }, "with": { "required": ["message"] } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_context" } } }, "then": { "properties": { "with": { "not": { "anyOf": [{ "required": ["transient", "join"] }, { "required": ["transient", "lead"] }, { "required": ["before", "join"] }, { "required": ["before", "lead"] }] } } } } }, { "if": { "required": ["on"], "properties": { "on": { "not": { "enum": ["pre_request", "post_response", "stop"] } } } }, "then": { "not": { "required": ["cut"] } } }, { "if": { "required": ["on"], "properties": { "on": { "not": { "enum": ["pre_request", "post_response", "stop"] } } } }, "then": { "properties": { "when": { "not": { "anyOf": [{ "type": "object", "required": ["count"], "properties": { "count": { "const": "tokens" } } }, { "type": "array", "contains": { "type": "object", "required": ["count"], "properties": { "count": { "const": "tokens" } } } }] } } } } }, { "if": { "required": ["on"], "properties": { "on": { "not": { "enum": ["pre_request", "post_response", "stop", "post_tool"] } } } }, "then": { "properties": { "when": { "not": { "anyOf": [{ "type": "object", "required": ["count"], "properties": { "count": { "const": "messages" } } }, { "type": "array", "contains": { "type": "object", "required": ["count"], "properties": { "count": { "const": "messages" } } } }] } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_end" } } }, "then": { "properties": { "on": { "enum": ["pre_request", "post_response", "post_tool", "stop"] }, "with": { "additionalProperties": false, "properties": { "text": { "type": "string" } } } } } }, { "if": { "required": ["run", "on"], "properties": { "run": { "const": "core_context" }, "on": { "not": { "const": "user_prompt" } } } }, "then": { "properties": { "with": { "not": { "required": ["before"] } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_replace" } } }, "then": { "required": ["with"], "properties": { "on": { "const": "user_prompt" }, "with": { "required": ["text"], "additionalProperties": false, "properties": { "text": { "type": "string" }, "key": { "type": "string" } } } } } }, { "if": { "required": ["run"], "properties": { "run": { "const": "core_defer" } } }, "then": { "properties": { "on": { "const": "pre_tool" }, "with": { "additionalProperties": false, "properties": { "text": { "type": "string" } } } } } }] };
var schema49 = { "type": "object", "required": ["role"], "additionalProperties": false, "properties": { "role": { "enum": ["system", "developer", "user", "assistant"] }, "group": { "type": "string" }, "lead": { "type": "boolean" } }, "if": { "properties": { "role": { "const": "assistant" } } }, "then": { "not": { "anyOf": [{ "required": ["group"] }, { "required": ["lead"] }] } } };
var schema66 = { "type": "object", "additionalProperties": false, "properties": { "tokens": { "type": "integer", "minimum": 1 }, "messages": { "type": "integer", "minimum": 1 }, "at": { "enum": ["turn", "user", "any"] } }, "oneOf": [{ "required": ["tokens"] }, { "required": ["messages"] }] };
var pattern17 = new RegExp("^[a-zA-Z0-9_.-]{1,64}$", "u");
var schema55 = { "type": "object", "required": ["count"], "additionalProperties": false, "properties": { "count": { "enum": ["steps", "replies", "calls", "failed_calls", "fired", "messages", "tokens"] }, "since": { "$ref": "#/$defs/since" }, "min": { "anyOf": [{ "$ref": "#/$defs/tokens_bound" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/tokens_bound" } }] }, "max": { "anyOf": [{ "$ref": "#/$defs/tokens_bound" }, { "type": "array", "minItems": 1, "items": { "$ref": "#/$defs/tokens_bound" } }] } }, "anyOf": [{ "required": ["min"] }, { "required": ["max"] }], "allOf": [{ "if": { "properties": { "count": { "enum": ["messages", "tokens"] } } }, "then": { "not": { "required": ["since"] } } }, { "if": { "properties": { "count": { "not": { "const": "tokens" } } } }, "then": { "properties": { "min": { "type": "integer" }, "max": { "type": "integer" } } } }] };
var schema57 = { "anyOf": [{ "enum": ["@turn", "@reply", "@fired", "@compaction"] }, { "$ref": "#/$defs/id" }] };
function validate35(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate35.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs0 = errors;
  let valid0 = false;
  const _errs1 = errors;
  if (!(data === "@turn" || data === "@reply" || data === "@fired" || data === "@compaction")) {
    const err0 = { instancePath, schemaPath: "#/anyOf/0/enum", keyword: "enum", params: { allowedValues: schema57.anyOf[0].enum }, message: "must be equal to one of the allowed values" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  var _valid0 = _errs1 === errors;
  valid0 = valid0 || _valid0;
  const _errs2 = errors;
  if (typeof data === "string") {
    if (!pattern4.test(data)) {
      const err1 = { instancePath, schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
  } else {
    const err2 = { instancePath, schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
    if (vErrors === null) {
      vErrors = [err2];
    } else {
      vErrors.push(err2);
    }
    errors++;
  }
  var _valid0 = _errs2 === errors;
  valid0 = valid0 || _valid0;
  if (!valid0) {
    const err3 = { instancePath, schemaPath: "#/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
    if (vErrors === null) {
      vErrors = [err3];
    } else {
      vErrors.push(err3);
    }
    errors++;
  } else {
    errors = _errs0;
    if (vErrors !== null) {
      if (_errs0) {
        vErrors.length = _errs0;
      } else {
        vErrors = null;
      }
    }
  }
  validate35.errors = vErrors;
  return errors === 0;
}
validate35.evaluated = { "dynamicProps": false, "dynamicItems": false };
function validate34(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate34.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs0 = errors;
  let valid0 = false;
  const _errs1 = errors;
  if (!validate35(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate35.errors : vErrors.concat(validate35.errors);
    errors = vErrors.length;
  }
  var _valid0 = _errs1 === errors;
  valid0 = valid0 || _valid0;
  const _errs2 = errors;
  if (Array.isArray(data)) {
    if (data.length < 1) {
      const err0 = { instancePath, schemaPath: "#/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    const len0 = data.length;
    for (let i0 = 0; i0 < len0; i0++) {
      if (!validate35(data[i0], { instancePath: instancePath + "/" + i0, parentData: data, parentDataProperty: i0, rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate35.errors : vErrors.concat(validate35.errors);
        errors = vErrors.length;
      }
    }
  } else {
    const err1 = { instancePath, schemaPath: "#/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
    if (vErrors === null) {
      vErrors = [err1];
    } else {
      vErrors.push(err1);
    }
    errors++;
  }
  var _valid0 = _errs2 === errors;
  valid0 = valid0 || _valid0;
  if (_valid0) {
    var items0 = true;
  }
  if (!valid0) {
    const err2 = { instancePath, schemaPath: "#/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
    if (vErrors === null) {
      vErrors = [err2];
    } else {
      vErrors.push(err2);
    }
    errors++;
  } else {
    errors = _errs0;
    if (vErrors !== null) {
      if (_errs0) {
        vErrors.length = _errs0;
      } else {
        vErrors = null;
      }
    }
  }
  validate34.errors = vErrors;
  evaluated0.items = items0;
  return errors === 0;
}
validate34.evaluated = { "dynamicProps": false, "dynamicItems": true };
function validate39(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate39.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs0 = errors;
  let valid0 = false;
  const _errs1 = errors;
  if (!(typeof data == "number" && (!(data % 1) && !isNaN(data)))) {
    const err0 = { instancePath, schemaPath: "#/anyOf/0/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
    if (vErrors === null) {
      vErrors = [err0];
    } else {
      vErrors.push(err0);
    }
    errors++;
  }
  if (typeof data == "number") {
    if (data < 0 || isNaN(data)) {
      const err1 = { instancePath, schemaPath: "#/anyOf/0/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
  }
  var _valid0 = _errs1 === errors;
  valid0 = valid0 || _valid0;
  const _errs3 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.window === void 0) {
      const err2 = { instancePath, schemaPath: "#/$defs/window_bound/required", keyword: "required", params: { missingProperty: "window" }, message: "must have required property 'window'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "window" || key0 === "less")) {
        const err3 = { instancePath, schemaPath: "#/$defs/window_bound/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.window !== void 0) {
      let data0 = data.window;
      if (typeof data0 == "number") {
        if (data0 < 0 || isNaN(data0)) {
          const err4 = { instancePath: instancePath + "/window", schemaPath: "#/$defs/window_bound/properties/window/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err4];
          } else {
            vErrors.push(err4);
          }
          errors++;
        }
      } else {
        const err5 = { instancePath: instancePath + "/window", schemaPath: "#/$defs/window_bound/properties/window/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
    }
    if (data.less !== void 0) {
      let data1 = data.less;
      if (!(typeof data1 == "number" && (!(data1 % 1) && !isNaN(data1)))) {
        const err6 = { instancePath: instancePath + "/less", schemaPath: "#/$defs/window_bound/properties/less/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
      if (typeof data1 == "number") {
        if (data1 < 0 || isNaN(data1)) {
          const err7 = { instancePath: instancePath + "/less", schemaPath: "#/$defs/window_bound/properties/less/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err7];
          } else {
            vErrors.push(err7);
          }
          errors++;
        }
      }
    }
  } else {
    const err8 = { instancePath, schemaPath: "#/$defs/window_bound/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err8];
    } else {
      vErrors.push(err8);
    }
    errors++;
  }
  var _valid0 = _errs3 === errors;
  valid0 = valid0 || _valid0;
  if (_valid0) {
    var props0 = true;
  }
  if (!valid0) {
    const err9 = { instancePath, schemaPath: "#/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
    if (vErrors === null) {
      vErrors = [err9];
    } else {
      vErrors.push(err9);
    }
    errors++;
  } else {
    errors = _errs0;
    if (vErrors !== null) {
      if (_errs0) {
        vErrors.length = _errs0;
      } else {
        vErrors = null;
      }
    }
  }
  validate39.errors = vErrors;
  evaluated0.props = props0;
  return errors === 0;
}
validate39.evaluated = { "dynamicProps": true, "dynamicItems": false };
function validate33(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate33.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs1 = errors;
  let valid0 = false;
  const _errs2 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.min === void 0) {
      const err0 = { instancePath, schemaPath: "#/anyOf/0/required", keyword: "required", params: { missingProperty: "min" }, message: "must have required property 'min'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
  }
  var _valid0 = _errs2 === errors;
  valid0 = valid0 || _valid0;
  const _errs3 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.max === void 0) {
      const err1 = { instancePath, schemaPath: "#/anyOf/1/required", keyword: "required", params: { missingProperty: "max" }, message: "must have required property 'max'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
  }
  var _valid0 = _errs3 === errors;
  valid0 = valid0 || _valid0;
  if (!valid0) {
    const err2 = { instancePath, schemaPath: "#/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
    if (vErrors === null) {
      vErrors = [err2];
    } else {
      vErrors.push(err2);
    }
    errors++;
  } else {
    errors = _errs1;
    if (vErrors !== null) {
      if (_errs1) {
        vErrors.length = _errs1;
      } else {
        vErrors = null;
      }
    }
  }
  const _errs5 = errors;
  let valid2 = true;
  const _errs6 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.count !== void 0) {
      let data0 = data.count;
      if (!(data0 === "messages" || data0 === "tokens")) {
        const err3 = {};
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
  }
  var _valid1 = _errs6 === errors;
  errors = _errs5;
  if (vErrors !== null) {
    if (_errs5) {
      vErrors.length = _errs5;
    } else {
      vErrors = null;
    }
  }
  if (_valid1) {
    const _errs8 = errors;
    const _errs9 = errors;
    const _errs10 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      let missing0;
      if (data.since === void 0 && (missing0 = "since")) {
        const err4 = {};
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    var valid4 = _errs10 === errors;
    if (valid4) {
      const err5 = { instancePath, schemaPath: "#/allOf/0/then/not", keyword: "not", params: {}, message: "must NOT be valid" };
      if (vErrors === null) {
        vErrors = [err5];
      } else {
        vErrors.push(err5);
      }
      errors++;
    } else {
      errors = _errs9;
      if (vErrors !== null) {
        if (_errs9) {
          vErrors.length = _errs9;
        } else {
          vErrors = null;
        }
      }
    }
    var _valid1 = _errs8 === errors;
    valid2 = _valid1;
  }
  if (!valid2) {
    const err6 = { instancePath, schemaPath: "#/allOf/0/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err6];
    } else {
      vErrors.push(err6);
    }
    errors++;
  }
  const _errs12 = errors;
  let valid5 = true;
  const _errs13 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.count !== void 0) {
      const _errs15 = errors;
      const _errs16 = errors;
      if ("tokens" !== data.count) {
        const err7 = {};
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
      var valid7 = _errs16 === errors;
      if (valid7) {
        const err8 = {};
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      } else {
        errors = _errs15;
        if (vErrors !== null) {
          if (_errs15) {
            vErrors.length = _errs15;
          } else {
            vErrors = null;
          }
        }
      }
    }
  }
  var _valid2 = _errs13 === errors;
  errors = _errs12;
  if (vErrors !== null) {
    if (_errs12) {
      vErrors.length = _errs12;
    } else {
      vErrors = null;
    }
  }
  if (_valid2) {
    const _errs17 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.min !== void 0) {
        let data2 = data.min;
        if (!(typeof data2 == "number" && (!(data2 % 1) && !isNaN(data2)))) {
          const err9 = { instancePath: instancePath + "/min", schemaPath: "#/allOf/1/then/properties/min/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
      }
      if (data.max !== void 0) {
        let data3 = data.max;
        if (!(typeof data3 == "number" && (!(data3 % 1) && !isNaN(data3)))) {
          const err10 = { instancePath: instancePath + "/max", schemaPath: "#/allOf/1/then/properties/max/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
          if (vErrors === null) {
            vErrors = [err10];
          } else {
            vErrors.push(err10);
          }
          errors++;
        }
      }
    }
    var _valid2 = _errs17 === errors;
    valid5 = _valid2;
    if (valid5) {
      var props0 = {};
      props0.min = true;
      props0.max = true;
      props0.count = true;
    }
  }
  if (!valid5) {
    const err11 = { instancePath, schemaPath: "#/allOf/1/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err11];
    } else {
      vErrors.push(err11);
    }
    errors++;
  }
  if (props0 !== true) {
    props0 = props0 || {};
    props0.count = true;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.count === void 0) {
      const err12 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "count" }, message: "must have required property 'count'" };
      if (vErrors === null) {
        vErrors = [err12];
      } else {
        vErrors.push(err12);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "count" || key0 === "since" || key0 === "min" || key0 === "max")) {
        const err13 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
    }
    if (data.count !== void 0) {
      let data4 = data.count;
      if (!(data4 === "steps" || data4 === "replies" || data4 === "calls" || data4 === "failed_calls" || data4 === "fired" || data4 === "messages" || data4 === "tokens")) {
        const err14 = { instancePath: instancePath + "/count", schemaPath: "#/properties/count/enum", keyword: "enum", params: { allowedValues: schema55.properties.count.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err14];
        } else {
          vErrors.push(err14);
        }
        errors++;
      }
    }
    if (data.since !== void 0) {
      if (!validate34(data.since, { instancePath: instancePath + "/since", parentData: data, parentDataProperty: "since", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate34.errors : vErrors.concat(validate34.errors);
        errors = vErrors.length;
      }
    }
    if (data.min !== void 0) {
      let data6 = data.min;
      const _errs26 = errors;
      let valid10 = false;
      const _errs27 = errors;
      if (!validate39(data6, { instancePath: instancePath + "/min", parentData: data, parentDataProperty: "min", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate39.errors : vErrors.concat(validate39.errors);
        errors = vErrors.length;
      }
      var _valid3 = _errs27 === errors;
      valid10 = valid10 || _valid3;
      const _errs28 = errors;
      if (Array.isArray(data6)) {
        if (data6.length < 1) {
          const err15 = { instancePath: instancePath + "/min", schemaPath: "#/properties/min/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err15];
          } else {
            vErrors.push(err15);
          }
          errors++;
        }
        const len0 = data6.length;
        for (let i0 = 0; i0 < len0; i0++) {
          if (!validate39(data6[i0], { instancePath: instancePath + "/min/" + i0, parentData: data6, parentDataProperty: i0, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate39.errors : vErrors.concat(validate39.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err16 = { instancePath: instancePath + "/min", schemaPath: "#/properties/min/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err16];
        } else {
          vErrors.push(err16);
        }
        errors++;
      }
      var _valid3 = _errs28 === errors;
      valid10 = valid10 || _valid3;
      if (!valid10) {
        const err17 = { instancePath: instancePath + "/min", schemaPath: "#/properties/min/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err17];
        } else {
          vErrors.push(err17);
        }
        errors++;
      } else {
        errors = _errs26;
        if (vErrors !== null) {
          if (_errs26) {
            vErrors.length = _errs26;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.max !== void 0) {
      let data8 = data.max;
      const _errs32 = errors;
      let valid13 = false;
      const _errs33 = errors;
      if (!validate39(data8, { instancePath: instancePath + "/max", parentData: data, parentDataProperty: "max", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate39.errors : vErrors.concat(validate39.errors);
        errors = vErrors.length;
      }
      var _valid4 = _errs33 === errors;
      valid13 = valid13 || _valid4;
      const _errs34 = errors;
      if (Array.isArray(data8)) {
        if (data8.length < 1) {
          const err18 = { instancePath: instancePath + "/max", schemaPath: "#/properties/max/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err18];
          } else {
            vErrors.push(err18);
          }
          errors++;
        }
        const len1 = data8.length;
        for (let i1 = 0; i1 < len1; i1++) {
          if (!validate39(data8[i1], { instancePath: instancePath + "/max/" + i1, parentData: data8, parentDataProperty: i1, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate39.errors : vErrors.concat(validate39.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err19 = { instancePath: instancePath + "/max", schemaPath: "#/properties/max/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err19];
        } else {
          vErrors.push(err19);
        }
        errors++;
      }
      var _valid4 = _errs34 === errors;
      valid13 = valid13 || _valid4;
      if (!valid13) {
        const err20 = { instancePath: instancePath + "/max", schemaPath: "#/properties/max/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err20];
        } else {
          vErrors.push(err20);
        }
        errors++;
      } else {
        errors = _errs32;
        if (vErrors !== null) {
          if (_errs32) {
            vErrors.length = _errs32;
          } else {
            vErrors = null;
          }
        }
      }
    }
  } else {
    const err21 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err21];
    } else {
      vErrors.push(err21);
    }
    errors++;
  }
  validate33.errors = vErrors;
  return errors === 0;
}
validate33.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema61 = { "type": "object", "required": ["streak", "min"], "additionalProperties": false, "properties": { "streak": { "enum": ["calls", "steps"] }, "where": { "$ref": "#/$defs/call_predicate" }, "same": { "enum": ["call", "result"] }, "since": { "$ref": "#/$defs/since" }, "min": { "type": "integer", "minimum": 1 } } };
function validate46(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate46.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    for (const key0 in data) {
      if (!(key0 === "tool" || key0 === "ok" || key0 === "malformed" || key0 === "matches")) {
        const err0 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err0];
        } else {
          vErrors.push(err0);
        }
        errors++;
      }
    }
    if (data.tool !== void 0) {
      let data0 = data.tool;
      const _errs3 = errors;
      let valid1 = false;
      const _errs4 = errors;
      if (typeof data0 === "string") {
        if (!pattern4.test(data0)) {
          const err1 = { instancePath: instancePath + "/tool", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
          if (vErrors === null) {
            vErrors = [err1];
          } else {
            vErrors.push(err1);
          }
          errors++;
        }
      } else {
        const err2 = { instancePath: instancePath + "/tool", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err2];
        } else {
          vErrors.push(err2);
        }
        errors++;
      }
      var _valid0 = _errs4 === errors;
      valid1 = valid1 || _valid0;
      const _errs7 = errors;
      if (Array.isArray(data0)) {
        if (data0.length < 1) {
          const err3 = { instancePath: instancePath + "/tool", schemaPath: "#/properties/tool/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err3];
          } else {
            vErrors.push(err3);
          }
          errors++;
        }
        const len0 = data0.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data1 = data0[i0];
          if (typeof data1 === "string") {
            if (!pattern4.test(data1)) {
              const err4 = { instancePath: instancePath + "/tool/" + i0, schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
              if (vErrors === null) {
                vErrors = [err4];
              } else {
                vErrors.push(err4);
              }
              errors++;
            }
          } else {
            const err5 = { instancePath: instancePath + "/tool/" + i0, schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err5];
            } else {
              vErrors.push(err5);
            }
            errors++;
          }
        }
        let i1 = data0.length;
        let j0;
        if (i1 > 1) {
          outer0: for (; i1--; ) {
            for (j0 = i1; j0--; ) {
              if (func0(data0[i1], data0[j0])) {
                const err6 = { instancePath: instancePath + "/tool", schemaPath: "#/properties/tool/anyOf/1/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                if (vErrors === null) {
                  vErrors = [err6];
                } else {
                  vErrors.push(err6);
                }
                errors++;
                break outer0;
              }
            }
          }
        }
      } else {
        const err7 = { instancePath: instancePath + "/tool", schemaPath: "#/properties/tool/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
      var _valid0 = _errs7 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err8 = { instancePath: instancePath + "/tool", schemaPath: "#/properties/tool/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      } else {
        errors = _errs3;
        if (vErrors !== null) {
          if (_errs3) {
            vErrors.length = _errs3;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.ok !== void 0) {
      if (typeof data.ok !== "boolean") {
        const err9 = { instancePath: instancePath + "/ok", schemaPath: "#/properties/ok/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
    if (data.malformed !== void 0) {
      if (typeof data.malformed !== "boolean") {
        const err10 = { instancePath: instancePath + "/malformed", schemaPath: "#/properties/malformed/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
    }
    if (data.matches !== void 0) {
      if (typeof data.matches !== "string") {
        const err11 = { instancePath: instancePath + "/matches", schemaPath: "#/properties/matches/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err11];
        } else {
          vErrors.push(err11);
        }
        errors++;
      }
    }
  } else {
    const err12 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err12];
    } else {
      vErrors.push(err12);
    }
    errors++;
  }
  validate46.errors = vErrors;
  return errors === 0;
}
validate46.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate45(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate45.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.streak === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "streak" }, message: "must have required property 'streak'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.min === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "min" }, message: "must have required property 'min'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "streak" || key0 === "where" || key0 === "same" || key0 === "since" || key0 === "min")) {
        const err2 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err2];
        } else {
          vErrors.push(err2);
        }
        errors++;
      }
    }
    if (data.streak !== void 0) {
      let data0 = data.streak;
      if (!(data0 === "calls" || data0 === "steps")) {
        const err3 = { instancePath: instancePath + "/streak", schemaPath: "#/properties/streak/enum", keyword: "enum", params: { allowedValues: schema61.properties.streak.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.where !== void 0) {
      if (!validate46(data.where, { instancePath: instancePath + "/where", parentData: data, parentDataProperty: "where", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate46.errors : vErrors.concat(validate46.errors);
        errors = vErrors.length;
      }
    }
    if (data.same !== void 0) {
      let data2 = data.same;
      if (!(data2 === "call" || data2 === "result")) {
        const err4 = { instancePath: instancePath + "/same", schemaPath: "#/properties/same/enum", keyword: "enum", params: { allowedValues: schema61.properties.same.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.since !== void 0) {
      if (!validate34(data.since, { instancePath: instancePath + "/since", parentData: data, parentDataProperty: "since", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate34.errors : vErrors.concat(validate34.errors);
        errors = vErrors.length;
      }
    }
    if (data.min !== void 0) {
      let data4 = data.min;
      if (!(typeof data4 == "number" && (!(data4 % 1) && !isNaN(data4)))) {
        const err5 = { instancePath: instancePath + "/min", schemaPath: "#/properties/min/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
      if (typeof data4 == "number") {
        if (data4 < 1 || isNaN(data4)) {
          const err6 = { instancePath: instancePath + "/min", schemaPath: "#/properties/min/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err6];
          } else {
            vErrors.push(err6);
          }
          errors++;
        }
      }
    }
  } else {
    const err7 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err7];
    } else {
      vErrors.push(err7);
    }
    errors++;
  }
  validate45.errors = vErrors;
  return errors === 0;
}
validate45.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate32(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate32.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs0 = errors;
  let valid0 = false;
  let passing0 = null;
  const _errs1 = errors;
  if (!validate33(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate33.errors : vErrors.concat(validate33.errors);
    errors = vErrors.length;
  }
  var _valid0 = _errs1 === errors;
  if (_valid0) {
    valid0 = true;
    passing0 = 0;
    var props0 = true;
  }
  const _errs2 = errors;
  if (!validate45(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate45.errors : vErrors.concat(validate45.errors);
    errors = vErrors.length;
  }
  var _valid0 = _errs2 === errors;
  if (_valid0 && valid0) {
    valid0 = false;
    passing0 = [passing0, 1];
  } else {
    if (_valid0) {
      valid0 = true;
      passing0 = 1;
      if (props0 !== true) {
        props0 = true;
      }
    }
    const _errs3 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.changed === void 0) {
        const err0 = { instancePath, schemaPath: "#/$defs/changed_condition/required", keyword: "required", params: { missingProperty: "changed" }, message: "must have required property 'changed'" };
        if (vErrors === null) {
          vErrors = [err0];
        } else {
          vErrors.push(err0);
        }
        errors++;
      }
      for (const key0 in data) {
        if (!(key0 === "changed" || key0 === "of")) {
          const err1 = { instancePath, schemaPath: "#/$defs/changed_condition/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
          if (vErrors === null) {
            vErrors = [err1];
          } else {
            vErrors.push(err1);
          }
          errors++;
        }
      }
      if (data.changed !== void 0) {
        let data0 = data.changed;
        if (typeof data0 === "string") {
          if (func2(data0) < 1) {
            const err2 = { instancePath: instancePath + "/changed", schemaPath: "#/$defs/changed_condition/properties/changed/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
            if (vErrors === null) {
              vErrors = [err2];
            } else {
              vErrors.push(err2);
            }
            errors++;
          }
        } else {
          const err3 = { instancePath: instancePath + "/changed", schemaPath: "#/$defs/changed_condition/properties/changed/type", keyword: "type", params: { type: "string" }, message: "must be string" };
          if (vErrors === null) {
            vErrors = [err3];
          } else {
            vErrors.push(err3);
          }
          errors++;
        }
      }
      if (data.of !== void 0) {
        let data1 = data.of;
        const _errs10 = errors;
        let valid3 = false;
        const _errs11 = errors;
        if (typeof data1 === "string") {
          if (!pattern17.test(data1)) {
            const err4 = { instancePath: instancePath + "/of", schemaPath: "#/$defs/changed_condition/properties/of/anyOf/0/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_.-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_.-]{1,64}$"' };
            if (vErrors === null) {
              vErrors = [err4];
            } else {
              vErrors.push(err4);
            }
            errors++;
          }
        } else {
          const err5 = { instancePath: instancePath + "/of", schemaPath: "#/$defs/changed_condition/properties/of/anyOf/0/type", keyword: "type", params: { type: "string" }, message: "must be string" };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
        var _valid1 = _errs11 === errors;
        valid3 = valid3 || _valid1;
        const _errs13 = errors;
        if (Array.isArray(data1)) {
          if (data1.length < 1) {
            const err6 = { instancePath: instancePath + "/of", schemaPath: "#/$defs/changed_condition/properties/of/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
            if (vErrors === null) {
              vErrors = [err6];
            } else {
              vErrors.push(err6);
            }
            errors++;
          }
          const len0 = data1.length;
          for (let i0 = 0; i0 < len0; i0++) {
            let data2 = data1[i0];
            if (typeof data2 === "string") {
              if (!pattern17.test(data2)) {
                const err7 = { instancePath: instancePath + "/of/" + i0, schemaPath: "#/$defs/changed_condition/properties/of/anyOf/1/items/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_.-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_.-]{1,64}$"' };
                if (vErrors === null) {
                  vErrors = [err7];
                } else {
                  vErrors.push(err7);
                }
                errors++;
              }
            } else {
              const err8 = { instancePath: instancePath + "/of/" + i0, schemaPath: "#/$defs/changed_condition/properties/of/anyOf/1/items/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err8];
              } else {
                vErrors.push(err8);
              }
              errors++;
            }
          }
          let i1 = data1.length;
          let j0;
          if (i1 > 1) {
            const indices0 = {};
            for (; i1--; ) {
              let item0 = data1[i1];
              if (typeof item0 !== "string") {
                continue;
              }
              if (typeof indices0[item0] == "number") {
                j0 = indices0[item0];
                const err9 = { instancePath: instancePath + "/of", schemaPath: "#/$defs/changed_condition/properties/of/anyOf/1/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                if (vErrors === null) {
                  vErrors = [err9];
                } else {
                  vErrors.push(err9);
                }
                errors++;
                break;
              }
              indices0[item0] = i1;
            }
          }
        } else {
          const err10 = { instancePath: instancePath + "/of", schemaPath: "#/$defs/changed_condition/properties/of/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
          if (vErrors === null) {
            vErrors = [err10];
          } else {
            vErrors.push(err10);
          }
          errors++;
        }
        var _valid1 = _errs13 === errors;
        valid3 = valid3 || _valid1;
        if (!valid3) {
          const err11 = { instancePath: instancePath + "/of", schemaPath: "#/$defs/changed_condition/properties/of/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        } else {
          errors = _errs10;
          if (vErrors !== null) {
            if (_errs10) {
              vErrors.length = _errs10;
            } else {
              vErrors = null;
            }
          }
        }
      }
    } else {
      const err12 = { instancePath, schemaPath: "#/$defs/changed_condition/type", keyword: "type", params: { type: "object" }, message: "must be object" };
      if (vErrors === null) {
        vErrors = [err12];
      } else {
        vErrors.push(err12);
      }
      errors++;
    }
    var _valid0 = _errs3 === errors;
    if (_valid0 && valid0) {
      valid0 = false;
      passing0 = [passing0, 2];
    } else {
      if (_valid0) {
        valid0 = true;
        passing0 = 2;
        if (props0 !== true) {
          props0 = true;
        }
      }
    }
  }
  if (!valid0) {
    const err13 = { instancePath, schemaPath: "#/oneOf", keyword: "oneOf", params: { passingSchemas: passing0 }, message: "must match exactly one schema in oneOf" };
    if (vErrors === null) {
      vErrors = [err13];
    } else {
      vErrors.push(err13);
    }
    errors++;
  } else {
    errors = _errs0;
    if (vErrors !== null) {
      if (_errs0) {
        vErrors.length = _errs0;
      } else {
        vErrors = null;
      }
    }
  }
  validate32.errors = vErrors;
  evaluated0.props = props0;
  return errors === 0;
}
validate32.evaluated = { "dynamicProps": true, "dynamicItems": false };
function validate31(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate31.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs0 = errors;
  let valid0 = false;
  const _errs1 = errors;
  if (!validate32(data, { instancePath, parentData, parentDataProperty, rootData, dynamicAnchors })) {
    vErrors = vErrors === null ? validate32.errors : vErrors.concat(validate32.errors);
    errors = vErrors.length;
  } else {
    var props0 = validate32.evaluated.props;
  }
  var _valid0 = _errs1 === errors;
  valid0 = valid0 || _valid0;
  const _errs2 = errors;
  if (Array.isArray(data)) {
    if (data.length < 1) {
      const err0 = { instancePath, schemaPath: "#/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    const len0 = data.length;
    for (let i0 = 0; i0 < len0; i0++) {
      if (!validate32(data[i0], { instancePath: instancePath + "/" + i0, parentData: data, parentDataProperty: i0, rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate32.errors : vErrors.concat(validate32.errors);
        errors = vErrors.length;
      }
    }
  } else {
    const err1 = { instancePath, schemaPath: "#/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
    if (vErrors === null) {
      vErrors = [err1];
    } else {
      vErrors.push(err1);
    }
    errors++;
  }
  var _valid0 = _errs2 === errors;
  valid0 = valid0 || _valid0;
  if (_valid0) {
    var items0 = true;
  }
  if (!valid0) {
    const err2 = { instancePath, schemaPath: "#/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
    if (vErrors === null) {
      vErrors = [err2];
    } else {
      vErrors.push(err2);
    }
    errors++;
  } else {
    errors = _errs0;
    if (vErrors !== null) {
      if (_errs0) {
        vErrors.length = _errs0;
      } else {
        vErrors = null;
      }
    }
  }
  validate31.errors = vErrors;
  evaluated0.props = props0;
  evaluated0.items = items0;
  return errors === 0;
}
validate31.evaluated = { "dynamicProps": true, "dynamicItems": true };
function validate30(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate30.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  const _errs2 = errors;
  let valid1 = true;
  const _errs3 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing0;
    if (data.on === void 0 && (missing0 = "on")) {
      const err0 = {};
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        let data0 = data.on;
        if (!(data0 === "session_start" || data0 === "user_prompt" || data0 === "pre_request" || data0 === "post_response" || data0 === "stop")) {
          const err1 = {};
          if (vErrors === null) {
            vErrors = [err1];
          } else {
            vErrors.push(err1);
          }
          errors++;
        }
      }
    }
  }
  var _valid0 = _errs3 === errors;
  errors = _errs2;
  if (vErrors !== null) {
    if (_errs2) {
      vErrors.length = _errs2;
    } else {
      vErrors = null;
    }
  }
  if (_valid0) {
    const _errs5 = errors;
    const _errs6 = errors;
    const _errs7 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      let missing1;
      if (data.match === void 0 && (missing1 = "match")) {
        const err2 = {};
        if (vErrors === null) {
          vErrors = [err2];
        } else {
          vErrors.push(err2);
        }
        errors++;
      }
    }
    var valid3 = _errs7 === errors;
    if (valid3) {
      const err3 = { instancePath, schemaPath: "#/allOf/0/then/not", keyword: "not", params: {}, message: "must NOT be valid" };
      if (vErrors === null) {
        vErrors = [err3];
      } else {
        vErrors.push(err3);
      }
      errors++;
    } else {
      errors = _errs6;
      if (vErrors !== null) {
        if (_errs6) {
          vErrors.length = _errs6;
        } else {
          vErrors = null;
        }
      }
    }
    var _valid0 = _errs5 === errors;
    valid1 = _valid0;
  }
  if (!valid1) {
    const err4 = { instancePath, schemaPath: "#/allOf/0/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err4];
    } else {
      vErrors.push(err4);
    }
    errors++;
  }
  const _errs9 = errors;
  let valid4 = true;
  const _errs10 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing2;
    if (data.on === void 0 && (missing2 = "on") || data.run === void 0 && (missing2 = "run")) {
      const err5 = {};
      if (vErrors === null) {
        vErrors = [err5];
      } else {
        vErrors.push(err5);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        const _errs11 = errors;
        if (!(data.on === "session_start")) {
          const err6 = {};
          if (vErrors === null) {
            vErrors = [err6];
          } else {
            vErrors.push(err6);
          }
          errors++;
        }
        var valid5 = _errs11 === errors;
      } else {
        var valid5 = true;
      }
      if (valid5) {
        if (data.run !== void 0) {
          let data2 = data.run;
          const _errs12 = errors;
          if (typeof data2 === "string") {
            if (!pattern5.test(data2)) {
              const err7 = {};
              if (vErrors === null) {
                vErrors = [err7];
              } else {
                vErrors.push(err7);
              }
              errors++;
            }
          }
          var valid5 = _errs12 === errors;
        } else {
          var valid5 = true;
        }
      }
    }
  }
  var _valid1 = _errs10 === errors;
  errors = _errs9;
  if (vErrors !== null) {
    if (_errs9) {
      vErrors.length = _errs9;
    } else {
      vErrors = null;
    }
  }
  if (_valid1) {
    const _errs13 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.run !== void 0) {
        if ("core_context" !== data.run) {
          const err8 = { instancePath: instancePath + "/run", schemaPath: "#/allOf/1/then/properties/run/const", keyword: "const", params: { allowedValue: "core_context" }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err8];
          } else {
            vErrors.push(err8);
          }
          errors++;
        }
      }
    }
    var _valid1 = _errs13 === errors;
    valid4 = _valid1;
    if (valid4) {
      var props0 = {};
      props0.run = true;
      props0.on = true;
    }
  }
  if (!valid4) {
    const err9 = { instancePath, schemaPath: "#/allOf/1/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err9];
    } else {
      vErrors.push(err9);
    }
    errors++;
  }
  if (props0 !== true) {
    props0 = props0 || {};
    props0.on = true;
  }
  const _errs16 = errors;
  let valid7 = true;
  const _errs17 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing3;
    if (data.on === void 0 && (missing3 = "on") || data.run === void 0 && (missing3 = "run")) {
      const err10 = {};
      if (vErrors === null) {
        vErrors = [err10];
      } else {
        vErrors.push(err10);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        const _errs18 = errors;
        if ("pre_request" !== data.on) {
          const err11 = {};
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
        var valid8 = _errs18 === errors;
      } else {
        var valid8 = true;
      }
      if (valid8) {
        if (data.run !== void 0) {
          let data5 = data.run;
          const _errs19 = errors;
          if (typeof data5 === "string") {
            if (!pattern5.test(data5)) {
              const err12 = {};
              if (vErrors === null) {
                vErrors = [err12];
              } else {
                vErrors.push(err12);
              }
              errors++;
            }
          }
          var valid8 = _errs19 === errors;
        } else {
          var valid8 = true;
        }
      }
    }
  }
  var _valid2 = _errs17 === errors;
  errors = _errs16;
  if (vErrors !== null) {
    if (_errs16) {
      vErrors.length = _errs16;
    } else {
      vErrors = null;
    }
  }
  if (_valid2) {
    const _errs20 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.run !== void 0) {
        let data6 = data.run;
        if (!(data6 === "core_context" || data6 === "core_end")) {
          const err13 = { instancePath: instancePath + "/run", schemaPath: "#/allOf/2/then/properties/run/enum", keyword: "enum", params: { allowedValues: schema42.allOf[2].then.properties.run.enum }, message: "must be equal to one of the allowed values" };
          if (vErrors === null) {
            vErrors = [err13];
          } else {
            vErrors.push(err13);
          }
          errors++;
        }
      }
    }
    var _valid2 = _errs20 === errors;
    valid7 = _valid2;
    if (valid7) {
      var props1 = {};
      props1.run = true;
      props1.on = true;
    }
  }
  if (!valid7) {
    const err14 = { instancePath, schemaPath: "#/allOf/2/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err14];
    } else {
      vErrors.push(err14);
    }
    errors++;
  }
  if (props0 !== true && props1 !== void 0) {
    if (props1 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props1);
    }
  }
  const _errs23 = errors;
  let valid10 = true;
  const _errs24 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing4;
    if (data.on === void 0 && (missing4 = "on") || data.run === void 0 && (missing4 = "run")) {
      const err15 = {};
      if (vErrors === null) {
        vErrors = [err15];
      } else {
        vErrors.push(err15);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        const _errs25 = errors;
        if ("post_response" !== data.on) {
          const err16 = {};
          if (vErrors === null) {
            vErrors = [err16];
          } else {
            vErrors.push(err16);
          }
          errors++;
        }
        var valid11 = _errs25 === errors;
      } else {
        var valid11 = true;
      }
      if (valid11) {
        if (data.run !== void 0) {
          let data8 = data.run;
          const _errs26 = errors;
          if (typeof data8 === "string") {
            if (!pattern5.test(data8)) {
              const err17 = {};
              if (vErrors === null) {
                vErrors = [err17];
              } else {
                vErrors.push(err17);
              }
              errors++;
            }
          }
          var valid11 = _errs26 === errors;
        } else {
          var valid11 = true;
        }
      }
    }
  }
  var _valid3 = _errs24 === errors;
  errors = _errs23;
  if (vErrors !== null) {
    if (_errs23) {
      vErrors.length = _errs23;
    } else {
      vErrors = null;
    }
  }
  if (_valid3) {
    const _errs27 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.run !== void 0) {
        if ("core_end" !== data.run) {
          const err18 = { instancePath: instancePath + "/run", schemaPath: "#/allOf/3/then/properties/run/const", keyword: "const", params: { allowedValue: "core_end" }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err18];
          } else {
            vErrors.push(err18);
          }
          errors++;
        }
      }
    }
    var _valid3 = _errs27 === errors;
    valid10 = _valid3;
    if (valid10) {
      var props2 = {};
      props2.run = true;
      props2.on = true;
    }
  }
  if (!valid10) {
    const err19 = { instancePath, schemaPath: "#/allOf/3/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err19];
    } else {
      vErrors.push(err19);
    }
    errors++;
  }
  if (props0 !== true && props2 !== void 0) {
    if (props2 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props2);
    }
  }
  const _errs30 = errors;
  let valid13 = true;
  const _errs31 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing5;
    if (data.on === void 0 && (missing5 = "on")) {
      const err20 = {};
      if (vErrors === null) {
        vErrors = [err20];
      } else {
        vErrors.push(err20);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        if (!(data.on === "pre_check")) {
          const err21 = {};
          if (vErrors === null) {
            vErrors = [err21];
          } else {
            vErrors.push(err21);
          }
          errors++;
        }
      }
    }
  }
  var _valid4 = _errs31 === errors;
  errors = _errs30;
  if (vErrors !== null) {
    if (_errs30) {
      vErrors.length = _errs30;
    } else {
      vErrors = null;
    }
  }
  if (_valid4) {
    const _errs33 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.run !== void 0) {
        let data11 = data.run;
        const _errs35 = errors;
        const _errs36 = errors;
        if (typeof data11 === "string") {
          if (!pattern5.test(data11)) {
            const err22 = {};
            if (vErrors === null) {
              vErrors = [err22];
            } else {
              vErrors.push(err22);
            }
            errors++;
          }
        }
        var valid16 = _errs36 === errors;
        if (valid16) {
          const err23 = { instancePath: instancePath + "/run", schemaPath: "#/allOf/4/then/properties/run/not", keyword: "not", params: {}, message: "must NOT be valid" };
          if (vErrors === null) {
            vErrors = [err23];
          } else {
            vErrors.push(err23);
          }
          errors++;
        } else {
          errors = _errs35;
          if (vErrors !== null) {
            if (_errs35) {
              vErrors.length = _errs35;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
    var _valid4 = _errs33 === errors;
    valid13 = _valid4;
    if (valid13) {
      var props3 = {};
      props3.run = true;
      props3.on = true;
    }
  }
  if (!valid13) {
    const err24 = { instancePath, schemaPath: "#/allOf/4/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err24];
    } else {
      vErrors.push(err24);
    }
    errors++;
  }
  if (props0 !== true && props3 !== void 0) {
    if (props3 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props3);
    }
  }
  const _errs38 = errors;
  let valid17 = true;
  const _errs39 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing6;
    if (data.run === void 0 && (missing6 = "run")) {
      const err25 = {};
      if (vErrors === null) {
        vErrors = [err25];
      } else {
        vErrors.push(err25);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_called_since" !== data.run) {
          const err26 = {};
          if (vErrors === null) {
            vErrors = [err26];
          } else {
            vErrors.push(err26);
          }
          errors++;
        }
      }
    }
  }
  var _valid5 = _errs39 === errors;
  errors = _errs38;
  if (vErrors !== null) {
    if (_errs38) {
      vErrors.length = _errs38;
    } else {
      vErrors = null;
    }
  }
  if (_valid5) {
    const _errs41 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with === void 0) {
        const err27 = { instancePath, schemaPath: "#/allOf/5/then/required", keyword: "required", params: { missingProperty: "with" }, message: "must have required property 'with'" };
        if (vErrors === null) {
          vErrors = [err27];
        } else {
          vErrors.push(err27);
        }
        errors++;
      }
      if (data.with !== void 0) {
        let data13 = data.with;
        if (data13 && typeof data13 == "object" && !Array.isArray(data13)) {
          if (data13.tool === void 0) {
            const err28 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/5/then/properties/with/required", keyword: "required", params: { missingProperty: "tool" }, message: "must have required property 'tool'" };
            if (vErrors === null) {
              vErrors = [err28];
            } else {
              vErrors.push(err28);
            }
            errors++;
          }
          for (const key0 in data13) {
            if (!(key0 === "tool" || key0 === "since")) {
              const err29 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/5/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err29];
              } else {
                vErrors.push(err29);
              }
              errors++;
            }
          }
          if (data13.tool !== void 0) {
            let data14 = data13.tool;
            const _errs45 = errors;
            let valid21 = false;
            const _errs46 = errors;
            if (typeof data14 === "string") {
              if (!pattern4.test(data14)) {
                const err30 = { instancePath: instancePath + "/with/tool", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
                if (vErrors === null) {
                  vErrors = [err30];
                } else {
                  vErrors.push(err30);
                }
                errors++;
              }
            } else {
              const err31 = { instancePath: instancePath + "/with/tool", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err31];
              } else {
                vErrors.push(err31);
              }
              errors++;
            }
            var _valid6 = _errs46 === errors;
            valid21 = valid21 || _valid6;
            const _errs49 = errors;
            if (Array.isArray(data14)) {
              if (data14.length < 1) {
                const err32 = { instancePath: instancePath + "/with/tool", schemaPath: "#/allOf/5/then/properties/with/properties/tool/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
                if (vErrors === null) {
                  vErrors = [err32];
                } else {
                  vErrors.push(err32);
                }
                errors++;
              }
              const len0 = data14.length;
              for (let i0 = 0; i0 < len0; i0++) {
                let data15 = data14[i0];
                if (typeof data15 === "string") {
                  if (!pattern4.test(data15)) {
                    const err33 = { instancePath: instancePath + "/with/tool/" + i0, schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
                    if (vErrors === null) {
                      vErrors = [err33];
                    } else {
                      vErrors.push(err33);
                    }
                    errors++;
                  }
                } else {
                  const err34 = { instancePath: instancePath + "/with/tool/" + i0, schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                  if (vErrors === null) {
                    vErrors = [err34];
                  } else {
                    vErrors.push(err34);
                  }
                  errors++;
                }
              }
              let i1 = data14.length;
              let j0;
              if (i1 > 1) {
                outer0: for (; i1--; ) {
                  for (j0 = i1; j0--; ) {
                    if (func0(data14[i1], data14[j0])) {
                      const err35 = { instancePath: instancePath + "/with/tool", schemaPath: "#/allOf/5/then/properties/with/properties/tool/anyOf/1/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                      if (vErrors === null) {
                        vErrors = [err35];
                      } else {
                        vErrors.push(err35);
                      }
                      errors++;
                      break outer0;
                    }
                  }
                }
              }
            } else {
              const err36 = { instancePath: instancePath + "/with/tool", schemaPath: "#/allOf/5/then/properties/with/properties/tool/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
              if (vErrors === null) {
                vErrors = [err36];
              } else {
                vErrors.push(err36);
              }
              errors++;
            }
            var _valid6 = _errs49 === errors;
            valid21 = valid21 || _valid6;
            if (!valid21) {
              const err37 = { instancePath: instancePath + "/with/tool", schemaPath: "#/allOf/5/then/properties/with/properties/tool/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
              if (vErrors === null) {
                vErrors = [err37];
              } else {
                vErrors.push(err37);
              }
              errors++;
            } else {
              errors = _errs45;
              if (vErrors !== null) {
                if (_errs45) {
                  vErrors.length = _errs45;
                } else {
                  vErrors = null;
                }
              }
            }
          }
          if (data13.since !== void 0) {
            let data16 = data13.since;
            const _errs55 = errors;
            let valid27 = false;
            const _errs56 = errors;
            if (typeof data16 === "string") {
              if (!pattern4.test(data16)) {
                const err38 = { instancePath: instancePath + "/with/since", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
                if (vErrors === null) {
                  vErrors = [err38];
                } else {
                  vErrors.push(err38);
                }
                errors++;
              }
            } else {
              const err39 = { instancePath: instancePath + "/with/since", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err39];
              } else {
                vErrors.push(err39);
              }
              errors++;
            }
            var _valid7 = _errs56 === errors;
            valid27 = valid27 || _valid7;
            const _errs59 = errors;
            if ("@turn" !== data16) {
              const err40 = { instancePath: instancePath + "/with/since", schemaPath: "#/allOf/5/then/properties/with/properties/since/anyOf/1/const", keyword: "const", params: { allowedValue: "@turn" }, message: "must be equal to constant" };
              if (vErrors === null) {
                vErrors = [err40];
              } else {
                vErrors.push(err40);
              }
              errors++;
            }
            var _valid7 = _errs59 === errors;
            valid27 = valid27 || _valid7;
            if (!valid27) {
              const err41 = { instancePath: instancePath + "/with/since", schemaPath: "#/allOf/5/then/properties/with/properties/since/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
              if (vErrors === null) {
                vErrors = [err41];
              } else {
                vErrors.push(err41);
              }
              errors++;
            } else {
              errors = _errs55;
              if (vErrors !== null) {
                if (_errs55) {
                  vErrors.length = _errs55;
                } else {
                  vErrors = null;
                }
              }
            }
          }
        }
      }
    }
    var _valid5 = _errs41 === errors;
    valid17 = _valid5;
    if (valid17) {
      var props4 = {};
      props4.with = true;
      props4.run = true;
    }
  }
  if (!valid17) {
    const err42 = { instancePath, schemaPath: "#/allOf/5/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err42];
    } else {
      vErrors.push(err42);
    }
    errors++;
  }
  if (props0 !== true && props4 !== void 0) {
    if (props4 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props4);
    }
  }
  const _errs61 = errors;
  let valid29 = true;
  const _errs62 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing7;
    if (data.run === void 0 && (missing7 = "run")) {
      const err43 = {};
      if (vErrors === null) {
        vErrors = [err43];
      } else {
        vErrors.push(err43);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_last_result" !== data.run) {
          const err44 = {};
          if (vErrors === null) {
            vErrors = [err44];
          } else {
            vErrors.push(err44);
          }
          errors++;
        }
      }
    }
  }
  var _valid8 = _errs62 === errors;
  errors = _errs61;
  if (vErrors !== null) {
    if (_errs61) {
      vErrors.length = _errs61;
    } else {
      vErrors = null;
    }
  }
  if (_valid8) {
    const _errs64 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with === void 0) {
        const err45 = { instancePath, schemaPath: "#/allOf/6/then/required", keyword: "required", params: { missingProperty: "with" }, message: "must have required property 'with'" };
        if (vErrors === null) {
          vErrors = [err45];
        } else {
          vErrors.push(err45);
        }
        errors++;
      }
      if (data.with !== void 0) {
        let data18 = data.with;
        if (data18 && typeof data18 == "object" && !Array.isArray(data18)) {
          if (data18.tool === void 0) {
            const err46 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/6/then/properties/with/required", keyword: "required", params: { missingProperty: "tool" }, message: "must have required property 'tool'" };
            if (vErrors === null) {
              vErrors = [err46];
            } else {
              vErrors.push(err46);
            }
            errors++;
          }
          if (data18.path === void 0) {
            const err47 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/6/then/properties/with/required", keyword: "required", params: { missingProperty: "path" }, message: "must have required property 'path'" };
            if (vErrors === null) {
              vErrors = [err47];
            } else {
              vErrors.push(err47);
            }
            errors++;
          }
          if (data18.eq === void 0) {
            const err48 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/6/then/properties/with/required", keyword: "required", params: { missingProperty: "eq" }, message: "must have required property 'eq'" };
            if (vErrors === null) {
              vErrors = [err48];
            } else {
              vErrors.push(err48);
            }
            errors++;
          }
          for (const key1 in data18) {
            if (!(key1 === "tool" || key1 === "path" || key1 === "eq")) {
              const err49 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/6/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err49];
              } else {
                vErrors.push(err49);
              }
              errors++;
            }
          }
          if (data18.tool !== void 0) {
            let data19 = data18.tool;
            if (typeof data19 === "string") {
              if (!pattern4.test(data19)) {
                const err50 = { instancePath: instancePath + "/with/tool", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
                if (vErrors === null) {
                  vErrors = [err50];
                } else {
                  vErrors.push(err50);
                }
                errors++;
              }
            } else {
              const err51 = { instancePath: instancePath + "/with/tool", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err51];
              } else {
                vErrors.push(err51);
              }
              errors++;
            }
          }
          if (data18.path !== void 0) {
            if (typeof data18.path !== "string") {
              const err52 = { instancePath: instancePath + "/with/path", schemaPath: "#/allOf/6/then/properties/with/properties/path/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err52];
              } else {
                vErrors.push(err52);
              }
              errors++;
            }
          }
        }
      }
    }
    var _valid8 = _errs64 === errors;
    valid29 = _valid8;
    if (valid29) {
      var props5 = {};
      props5.with = true;
      props5.run = true;
    }
  }
  if (!valid29) {
    const err53 = { instancePath, schemaPath: "#/allOf/6/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err53];
    } else {
      vErrors.push(err53);
    }
    errors++;
  }
  if (props0 !== true && props5 !== void 0) {
    if (props5 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props5);
    }
  }
  const _errs73 = errors;
  let valid34 = true;
  const _errs74 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing8;
    if (data.run === void 0 && (missing8 = "run")) {
      const err54 = {};
      if (vErrors === null) {
        vErrors = [err54];
      } else {
        vErrors.push(err54);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_count" !== data.run) {
          const err55 = {};
          if (vErrors === null) {
            vErrors = [err55];
          } else {
            vErrors.push(err55);
          }
          errors++;
        }
      }
    }
  }
  var _valid9 = _errs74 === errors;
  errors = _errs73;
  if (vErrors !== null) {
    if (_errs73) {
      vErrors.length = _errs73;
    } else {
      vErrors = null;
    }
  }
  if (_valid9) {
    const _errs76 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with === void 0) {
        const err56 = { instancePath, schemaPath: "#/allOf/7/then/required", keyword: "required", params: { missingProperty: "with" }, message: "must have required property 'with'" };
        if (vErrors === null) {
          vErrors = [err56];
        } else {
          vErrors.push(err56);
        }
        errors++;
      }
      if (data.with !== void 0) {
        let data22 = data.with;
        if (data22 && typeof data22 == "object" && !Array.isArray(data22)) {
          if (data22.tool === void 0) {
            const err57 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/7/then/properties/with/required", keyword: "required", params: { missingProperty: "tool" }, message: "must have required property 'tool'" };
            if (vErrors === null) {
              vErrors = [err57];
            } else {
              vErrors.push(err57);
            }
            errors++;
          }
          if (data22.max === void 0) {
            const err58 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/7/then/properties/with/required", keyword: "required", params: { missingProperty: "max" }, message: "must have required property 'max'" };
            if (vErrors === null) {
              vErrors = [err58];
            } else {
              vErrors.push(err58);
            }
            errors++;
          }
          for (const key2 in data22) {
            if (!(key2 === "tool" || key2 === "max")) {
              const err59 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/7/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key2 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err59];
              } else {
                vErrors.push(err59);
              }
              errors++;
            }
          }
          if (data22.tool !== void 0) {
            let data23 = data22.tool;
            if (typeof data23 === "string") {
              if (!pattern4.test(data23)) {
                const err60 = { instancePath: instancePath + "/with/tool", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
                if (vErrors === null) {
                  vErrors = [err60];
                } else {
                  vErrors.push(err60);
                }
                errors++;
              }
            } else {
              const err61 = { instancePath: instancePath + "/with/tool", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err61];
              } else {
                vErrors.push(err61);
              }
              errors++;
            }
          }
          if (data22.max !== void 0) {
            let data24 = data22.max;
            if (!(typeof data24 == "number" && (!(data24 % 1) && !isNaN(data24)))) {
              const err62 = { instancePath: instancePath + "/with/max", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
              if (vErrors === null) {
                vErrors = [err62];
              } else {
                vErrors.push(err62);
              }
              errors++;
            }
            if (typeof data24 == "number") {
              if (data24 < 0 || isNaN(data24)) {
                const err63 = { instancePath: instancePath + "/with/max", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
                if (vErrors === null) {
                  vErrors = [err63];
                } else {
                  vErrors.push(err63);
                }
                errors++;
              }
            }
          }
        }
      }
    }
    var _valid9 = _errs76 === errors;
    valid34 = _valid9;
    if (valid34) {
      var props6 = {};
      props6.with = true;
      props6.run = true;
    }
  }
  if (!valid34) {
    const err64 = { instancePath, schemaPath: "#/allOf/7/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err64];
    } else {
      vErrors.push(err64);
    }
    errors++;
  }
  if (props0 !== true && props6 !== void 0) {
    if (props6 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props6);
    }
  }
  const _errs86 = errors;
  let valid40 = true;
  const _errs87 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing9;
    if (data.run === void 0 && (missing9 = "run")) {
      const err65 = {};
      if (vErrors === null) {
        vErrors = [err65];
      } else {
        vErrors.push(err65);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_deny" !== data.run) {
          const err66 = {};
          if (vErrors === null) {
            vErrors = [err66];
          } else {
            vErrors.push(err66);
          }
          errors++;
        }
      }
    }
  }
  var _valid10 = _errs87 === errors;
  errors = _errs86;
  if (vErrors !== null) {
    if (_errs86) {
      vErrors.length = _errs86;
    } else {
      vErrors = null;
    }
  }
  if (_valid10) {
    const _errs89 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with === void 0) {
        const err67 = { instancePath, schemaPath: "#/allOf/8/then/required", keyword: "required", params: { missingProperty: "with" }, message: "must have required property 'with'" };
        if (vErrors === null) {
          vErrors = [err67];
        } else {
          vErrors.push(err67);
        }
        errors++;
      }
      if (data.with !== void 0) {
        let data26 = data.with;
        if (data26 && typeof data26 == "object" && !Array.isArray(data26)) {
          if (data26.text === void 0) {
            const err68 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/8/then/properties/with/required", keyword: "required", params: { missingProperty: "text" }, message: "must have required property 'text'" };
            if (vErrors === null) {
              vErrors = [err68];
            } else {
              vErrors.push(err68);
            }
            errors++;
          }
          for (const key3 in data26) {
            if (!(key3 === "text")) {
              const err69 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/8/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err69];
              } else {
                vErrors.push(err69);
              }
              errors++;
            }
          }
          if (data26.text !== void 0) {
            if (typeof data26.text !== "string") {
              const err70 = { instancePath: instancePath + "/with/text", schemaPath: "#/allOf/8/then/properties/with/properties/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err70];
              } else {
                vErrors.push(err70);
              }
              errors++;
            }
          }
        }
      }
    }
    var _valid10 = _errs89 === errors;
    valid40 = _valid10;
    if (valid40) {
      var props7 = {};
      props7.with = true;
      props7.run = true;
    }
  }
  if (!valid40) {
    const err71 = { instancePath, schemaPath: "#/allOf/8/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err71];
    } else {
      vErrors.push(err71);
    }
    errors++;
  }
  if (props0 !== true && props7 !== void 0) {
    if (props7 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props7);
    }
  }
  const _errs95 = errors;
  let valid44 = true;
  const _errs96 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing10;
    if (data.run === void 0 && (missing10 = "run")) {
      const err72 = {};
      if (vErrors === null) {
        vErrors = [err72];
      } else {
        vErrors.push(err72);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_context" !== data.run) {
          const err73 = {};
          if (vErrors === null) {
            vErrors = [err73];
          } else {
            vErrors.push(err73);
          }
          errors++;
        }
      }
    }
  }
  var _valid11 = _errs96 === errors;
  errors = _errs95;
  if (vErrors !== null) {
    if (_errs95) {
      vErrors.length = _errs95;
    } else {
      vErrors = null;
    }
  }
  if (_valid11) {
    const _errs98 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with === void 0) {
        const err74 = { instancePath, schemaPath: "#/allOf/9/then/required", keyword: "required", params: { missingProperty: "with" }, message: "must have required property 'with'" };
        if (vErrors === null) {
          vErrors = [err74];
        } else {
          vErrors.push(err74);
        }
        errors++;
      }
      if (data.with !== void 0) {
        let data29 = data.with;
        if (data29 && typeof data29 == "object" && !Array.isArray(data29)) {
          if (data29.text === void 0) {
            const err75 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/9/then/properties/with/required", keyword: "required", params: { missingProperty: "text" }, message: "must have required property 'text'" };
            if (vErrors === null) {
              vErrors = [err75];
            } else {
              vErrors.push(err75);
            }
            errors++;
          }
          for (const key4 in data29) {
            if (!func1.call(schema42.allOf[9].then.properties.with.properties, key4)) {
              const err76 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/9/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key4 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err76];
              } else {
                vErrors.push(err76);
              }
              errors++;
            }
          }
          if (data29.text !== void 0) {
            if (typeof data29.text !== "string") {
              const err77 = { instancePath: instancePath + "/with/text", schemaPath: "#/allOf/9/then/properties/with/properties/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err77];
              } else {
                vErrors.push(err77);
              }
              errors++;
            }
          }
          if (data29.wrap !== void 0) {
            if (typeof data29.wrap !== "boolean") {
              const err78 = { instancePath: instancePath + "/with/wrap", schemaPath: "#/allOf/9/then/properties/with/properties/wrap/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
              if (vErrors === null) {
                vErrors = [err78];
              } else {
                vErrors.push(err78);
              }
              errors++;
            }
          }
          if (data29.message !== void 0) {
            let data32 = data29.message;
            const _errs108 = errors;
            let valid49 = true;
            const _errs109 = errors;
            if (data32 && typeof data32 == "object" && !Array.isArray(data32)) {
              if (data32.role !== void 0) {
                if ("assistant" !== data32.role) {
                  const err79 = {};
                  if (vErrors === null) {
                    vErrors = [err79];
                  } else {
                    vErrors.push(err79);
                  }
                  errors++;
                }
              }
            }
            var _valid12 = _errs109 === errors;
            errors = _errs108;
            if (vErrors !== null) {
              if (_errs108) {
                vErrors.length = _errs108;
              } else {
                vErrors = null;
              }
            }
            if (_valid12) {
              const _errs111 = errors;
              const _errs112 = errors;
              const _errs113 = errors;
              const _errs114 = errors;
              let valid52 = false;
              const _errs115 = errors;
              if (data32 && typeof data32 == "object" && !Array.isArray(data32)) {
                let missing11;
                if (data32.group === void 0 && (missing11 = "group")) {
                  const err80 = {};
                  if (vErrors === null) {
                    vErrors = [err80];
                  } else {
                    vErrors.push(err80);
                  }
                  errors++;
                }
              }
              var _valid13 = _errs115 === errors;
              valid52 = valid52 || _valid13;
              const _errs116 = errors;
              if (data32 && typeof data32 == "object" && !Array.isArray(data32)) {
                let missing12;
                if (data32.lead === void 0 && (missing12 = "lead")) {
                  const err81 = {};
                  if (vErrors === null) {
                    vErrors = [err81];
                  } else {
                    vErrors.push(err81);
                  }
                  errors++;
                }
              }
              var _valid13 = _errs116 === errors;
              valid52 = valid52 || _valid13;
              if (!valid52) {
                const err82 = {};
                if (vErrors === null) {
                  vErrors = [err82];
                } else {
                  vErrors.push(err82);
                }
                errors++;
              } else {
                errors = _errs114;
                if (vErrors !== null) {
                  if (_errs114) {
                    vErrors.length = _errs114;
                  } else {
                    vErrors = null;
                  }
                }
              }
              var valid51 = _errs113 === errors;
              if (valid51) {
                const err83 = { instancePath: instancePath + "/with/message", schemaPath: "#/$defs/message/then/not", keyword: "not", params: {}, message: "must NOT be valid" };
                if (vErrors === null) {
                  vErrors = [err83];
                } else {
                  vErrors.push(err83);
                }
                errors++;
              } else {
                errors = _errs112;
                if (vErrors !== null) {
                  if (_errs112) {
                    vErrors.length = _errs112;
                  } else {
                    vErrors = null;
                  }
                }
              }
              var _valid12 = _errs111 === errors;
              valid49 = _valid12;
            }
            if (!valid49) {
              const err84 = { instancePath: instancePath + "/with/message", schemaPath: "#/$defs/message/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
              if (vErrors === null) {
                vErrors = [err84];
              } else {
                vErrors.push(err84);
              }
              errors++;
            }
            if (data32 && typeof data32 == "object" && !Array.isArray(data32)) {
              if (data32.role === void 0) {
                const err85 = { instancePath: instancePath + "/with/message", schemaPath: "#/$defs/message/required", keyword: "required", params: { missingProperty: "role" }, message: "must have required property 'role'" };
                if (vErrors === null) {
                  vErrors = [err85];
                } else {
                  vErrors.push(err85);
                }
                errors++;
              }
              for (const key5 in data32) {
                if (!(key5 === "role" || key5 === "group" || key5 === "lead")) {
                  const err86 = { instancePath: instancePath + "/with/message", schemaPath: "#/$defs/message/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key5 }, message: "must NOT have additional properties" };
                  if (vErrors === null) {
                    vErrors = [err86];
                  } else {
                    vErrors.push(err86);
                  }
                  errors++;
                }
              }
              if (data32.role !== void 0) {
                let data34 = data32.role;
                if (!(data34 === "system" || data34 === "developer" || data34 === "user" || data34 === "assistant")) {
                  const err87 = { instancePath: instancePath + "/with/message/role", schemaPath: "#/$defs/message/properties/role/enum", keyword: "enum", params: { allowedValues: schema49.properties.role.enum }, message: "must be equal to one of the allowed values" };
                  if (vErrors === null) {
                    vErrors = [err87];
                  } else {
                    vErrors.push(err87);
                  }
                  errors++;
                }
              }
              if (data32.group !== void 0) {
                if (typeof data32.group !== "string") {
                  const err88 = { instancePath: instancePath + "/with/message/group", schemaPath: "#/$defs/message/properties/group/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                  if (vErrors === null) {
                    vErrors = [err88];
                  } else {
                    vErrors.push(err88);
                  }
                  errors++;
                }
              }
              if (data32.lead !== void 0) {
                if (typeof data32.lead !== "boolean") {
                  const err89 = { instancePath: instancePath + "/with/message/lead", schemaPath: "#/$defs/message/properties/lead/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
                  if (vErrors === null) {
                    vErrors = [err89];
                  } else {
                    vErrors.push(err89);
                  }
                  errors++;
                }
              }
            } else {
              const err90 = { instancePath: instancePath + "/with/message", schemaPath: "#/$defs/message/type", keyword: "type", params: { type: "object" }, message: "must be object" };
              if (vErrors === null) {
                vErrors = [err90];
              } else {
                vErrors.push(err90);
              }
              errors++;
            }
          }
          if (data29.role !== void 0) {
            let data37 = data29.role;
            if (!(data37 === "user" || data37 === "developer" || data37 === "system")) {
              const err91 = { instancePath: instancePath + "/with/role", schemaPath: "#/allOf/9/then/properties/with/properties/role/enum", keyword: "enum", params: { allowedValues: schema42.allOf[9].then.properties.with.properties.role.enum }, message: "must be equal to one of the allowed values" };
              if (vErrors === null) {
                vErrors = [err91];
              } else {
                vErrors.push(err91);
              }
              errors++;
            }
          }
          if (data29.join !== void 0) {
            if (typeof data29.join !== "string") {
              const err92 = { instancePath: instancePath + "/with/join", schemaPath: "#/allOf/9/then/properties/with/properties/join/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err92];
              } else {
                vErrors.push(err92);
              }
              errors++;
            }
          }
          if (data29.lead !== void 0) {
            if (typeof data29.lead !== "boolean") {
              const err93 = { instancePath: instancePath + "/with/lead", schemaPath: "#/allOf/9/then/properties/with/properties/lead/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
              if (vErrors === null) {
                vErrors = [err93];
              } else {
                vErrors.push(err93);
              }
              errors++;
            }
          }
          if (data29.transient !== void 0) {
            let data40 = data29.transient;
            if (!(data40 === "request" || data40 === "until_tool")) {
              const err94 = { instancePath: instancePath + "/with/transient", schemaPath: "#/allOf/9/then/properties/with/properties/transient/enum", keyword: "enum", params: { allowedValues: schema42.allOf[9].then.properties.with.properties.transient.enum }, message: "must be equal to one of the allowed values" };
              if (vErrors === null) {
                vErrors = [err94];
              } else {
                vErrors.push(err94);
              }
              errors++;
            }
          }
          if (data29.before !== void 0) {
            if (typeof data29.before !== "boolean") {
              const err95 = { instancePath: instancePath + "/with/before", schemaPath: "#/allOf/9/then/properties/with/properties/before/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
              if (vErrors === null) {
                vErrors = [err95];
              } else {
                vErrors.push(err95);
              }
              errors++;
            }
          }
          if (data29.key !== void 0) {
            if (typeof data29.key !== "string") {
              const err96 = { instancePath: instancePath + "/with/key", schemaPath: "#/allOf/9/then/properties/with/properties/key/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err96];
              } else {
                vErrors.push(err96);
              }
              errors++;
            }
          }
        }
      }
    }
    var _valid11 = _errs98 === errors;
    valid44 = _valid11;
    if (valid44) {
      var props8 = {};
      props8.with = true;
      props8.run = true;
    }
  }
  if (!valid44) {
    const err97 = { instancePath, schemaPath: "#/allOf/9/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err97];
    } else {
      vErrors.push(err97);
    }
    errors++;
  }
  if (props0 !== true && props8 !== void 0) {
    if (props8 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props8);
    }
  }
  const _errs134 = errors;
  let valid54 = true;
  const _errs135 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing13;
    if (data.run === void 0 && (missing13 = "run") || data.on === void 0 && (missing13 = "on")) {
      const err98 = {};
      if (vErrors === null) {
        vErrors = [err98];
      } else {
        vErrors.push(err98);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        const _errs136 = errors;
        if ("core_context" !== data.run) {
          const err99 = {};
          if (vErrors === null) {
            vErrors = [err99];
          } else {
            vErrors.push(err99);
          }
          errors++;
        }
        var valid55 = _errs136 === errors;
      } else {
        var valid55 = true;
      }
      if (valid55) {
        if (data.on !== void 0) {
          let data44 = data.on;
          const _errs137 = errors;
          const _errs138 = errors;
          const _errs139 = errors;
          if (!(data44 === "user_prompt" || data44 === "pre_request" || data44 === "stop")) {
            const err100 = {};
            if (vErrors === null) {
              vErrors = [err100];
            } else {
              vErrors.push(err100);
            }
            errors++;
          }
          var valid56 = _errs139 === errors;
          if (valid56) {
            const err101 = {};
            if (vErrors === null) {
              vErrors = [err101];
            } else {
              vErrors.push(err101);
            }
            errors++;
          } else {
            errors = _errs138;
            if (vErrors !== null) {
              if (_errs138) {
                vErrors.length = _errs138;
              } else {
                vErrors = null;
              }
            }
          }
          var valid55 = _errs137 === errors;
        } else {
          var valid55 = true;
        }
      }
    }
  }
  var _valid14 = _errs135 === errors;
  errors = _errs134;
  if (vErrors !== null) {
    if (_errs134) {
      vErrors.length = _errs134;
    } else {
      vErrors = null;
    }
  }
  if (_valid14) {
    const _errs140 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with !== void 0) {
        let data45 = data.with;
        const _errs142 = errors;
        const _errs143 = errors;
        if (data45 && typeof data45 == "object" && !Array.isArray(data45)) {
          let missing14;
          if (data45.wrap === void 0 && (missing14 = "wrap")) {
            const err102 = {};
            if (vErrors === null) {
              vErrors = [err102];
            } else {
              vErrors.push(err102);
            }
            errors++;
          }
        }
        var valid58 = _errs143 === errors;
        if (valid58) {
          const err103 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/10/then/properties/with/not", keyword: "not", params: {}, message: "must NOT be valid" };
          if (vErrors === null) {
            vErrors = [err103];
          } else {
            vErrors.push(err103);
          }
          errors++;
        } else {
          errors = _errs142;
          if (vErrors !== null) {
            if (_errs142) {
              vErrors.length = _errs142;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
    var _valid14 = _errs140 === errors;
    valid54 = _valid14;
    if (valid54) {
      var props9 = {};
      props9.with = true;
      props9.run = true;
      props9.on = true;
    }
  }
  if (!valid54) {
    const err104 = { instancePath, schemaPath: "#/allOf/10/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err104];
    } else {
      vErrors.push(err104);
    }
    errors++;
  }
  if (props0 !== true && props9 !== void 0) {
    if (props9 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props9);
    }
  }
  const _errs145 = errors;
  let valid59 = true;
  const _errs146 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing15;
    if (data.run === void 0 && (missing15 = "run") || data.on === void 0 && (missing15 = "on")) {
      const err105 = {};
      if (vErrors === null) {
        vErrors = [err105];
      } else {
        vErrors.push(err105);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        const _errs147 = errors;
        if ("core_context" !== data.run) {
          const err106 = {};
          if (vErrors === null) {
            vErrors = [err106];
          } else {
            vErrors.push(err106);
          }
          errors++;
        }
        var valid60 = _errs147 === errors;
      } else {
        var valid60 = true;
      }
      if (valid60) {
        if (data.on !== void 0) {
          const _errs148 = errors;
          const _errs149 = errors;
          const _errs150 = errors;
          if ("session_start" !== data.on) {
            const err107 = {};
            if (vErrors === null) {
              vErrors = [err107];
            } else {
              vErrors.push(err107);
            }
            errors++;
          }
          var valid61 = _errs150 === errors;
          if (valid61) {
            const err108 = {};
            if (vErrors === null) {
              vErrors = [err108];
            } else {
              vErrors.push(err108);
            }
            errors++;
          } else {
            errors = _errs149;
            if (vErrors !== null) {
              if (_errs149) {
                vErrors.length = _errs149;
              } else {
                vErrors = null;
              }
            }
          }
          var valid60 = _errs148 === errors;
        } else {
          var valid60 = true;
        }
      }
    }
  }
  var _valid15 = _errs146 === errors;
  errors = _errs145;
  if (vErrors !== null) {
    if (_errs145) {
      vErrors.length = _errs145;
    } else {
      vErrors = null;
    }
  }
  if (_valid15) {
    const _errs151 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with !== void 0) {
        let data48 = data.with;
        const _errs153 = errors;
        const _errs154 = errors;
        if (data48 && typeof data48 == "object" && !Array.isArray(data48)) {
          let missing16;
          if (data48.message === void 0 && (missing16 = "message")) {
            const err109 = {};
            if (vErrors === null) {
              vErrors = [err109];
            } else {
              vErrors.push(err109);
            }
            errors++;
          }
        }
        var valid63 = _errs154 === errors;
        if (valid63) {
          const err110 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/11/then/properties/with/not", keyword: "not", params: {}, message: "must NOT be valid" };
          if (vErrors === null) {
            vErrors = [err110];
          } else {
            vErrors.push(err110);
          }
          errors++;
        } else {
          errors = _errs153;
          if (vErrors !== null) {
            if (_errs153) {
              vErrors.length = _errs153;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
    var _valid15 = _errs151 === errors;
    valid59 = _valid15;
    if (valid59) {
      var props10 = {};
      props10.with = true;
      props10.run = true;
      props10.on = true;
    }
  }
  if (!valid59) {
    const err111 = { instancePath, schemaPath: "#/allOf/11/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err111];
    } else {
      vErrors.push(err111);
    }
    errors++;
  }
  if (props0 !== true && props10 !== void 0) {
    if (props10 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props10);
    }
  }
  const _errs156 = errors;
  let valid64 = true;
  const _errs157 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing17;
    if (data.run === void 0 && (missing17 = "run")) {
      const err112 = {};
      if (vErrors === null) {
        vErrors = [err112];
      } else {
        vErrors.push(err112);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_context" !== data.run) {
          const err113 = {};
          if (vErrors === null) {
            vErrors = [err113];
          } else {
            vErrors.push(err113);
          }
          errors++;
        }
      }
    }
  }
  var _valid16 = _errs157 === errors;
  errors = _errs156;
  if (vErrors !== null) {
    if (_errs156) {
      vErrors.length = _errs156;
    } else {
      vErrors = null;
    }
  }
  if (_valid16) {
    const _errs159 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with !== void 0) {
        let data50 = data.with;
        const _errs161 = errors;
        let valid67 = true;
        const _errs162 = errors;
        const _errs163 = errors;
        let valid68 = false;
        const _errs164 = errors;
        if (data50 && typeof data50 == "object" && !Array.isArray(data50)) {
          let missing18;
          if (data50.role === void 0 && (missing18 = "role")) {
            const err114 = {};
            if (vErrors === null) {
              vErrors = [err114];
            } else {
              vErrors.push(err114);
            }
            errors++;
          }
        }
        var _valid18 = _errs164 === errors;
        valid68 = valid68 || _valid18;
        const _errs165 = errors;
        if (data50 && typeof data50 == "object" && !Array.isArray(data50)) {
          let missing19;
          if (data50.join === void 0 && (missing19 = "join")) {
            const err115 = {};
            if (vErrors === null) {
              vErrors = [err115];
            } else {
              vErrors.push(err115);
            }
            errors++;
          }
        }
        var _valid18 = _errs165 === errors;
        valid68 = valid68 || _valid18;
        const _errs166 = errors;
        if (data50 && typeof data50 == "object" && !Array.isArray(data50)) {
          let missing20;
          if (data50.lead === void 0 && (missing20 = "lead")) {
            const err116 = {};
            if (vErrors === null) {
              vErrors = [err116];
            } else {
              vErrors.push(err116);
            }
            errors++;
          }
        }
        var _valid18 = _errs166 === errors;
        valid68 = valid68 || _valid18;
        const _errs167 = errors;
        if (data50 && typeof data50 == "object" && !Array.isArray(data50)) {
          let missing21;
          if (data50.transient === void 0 && (missing21 = "transient")) {
            const err117 = {};
            if (vErrors === null) {
              vErrors = [err117];
            } else {
              vErrors.push(err117);
            }
            errors++;
          }
        }
        var _valid18 = _errs167 === errors;
        valid68 = valid68 || _valid18;
        const _errs168 = errors;
        if (data50 && typeof data50 == "object" && !Array.isArray(data50)) {
          let missing22;
          if (data50.before === void 0 && (missing22 = "before")) {
            const err118 = {};
            if (vErrors === null) {
              vErrors = [err118];
            } else {
              vErrors.push(err118);
            }
            errors++;
          }
        }
        var _valid18 = _errs168 === errors;
        valid68 = valid68 || _valid18;
        if (!valid68) {
          const err119 = {};
          if (vErrors === null) {
            vErrors = [err119];
          } else {
            vErrors.push(err119);
          }
          errors++;
        } else {
          errors = _errs163;
          if (vErrors !== null) {
            if (_errs163) {
              vErrors.length = _errs163;
            } else {
              vErrors = null;
            }
          }
        }
        var _valid17 = _errs162 === errors;
        errors = _errs161;
        if (vErrors !== null) {
          if (_errs161) {
            vErrors.length = _errs161;
          } else {
            vErrors = null;
          }
        }
        if (_valid17) {
          const _errs169 = errors;
          if (data50 && typeof data50 == "object" && !Array.isArray(data50)) {
            if (data50.wrap === void 0) {
              const err120 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/12/then/properties/with/then/required", keyword: "required", params: { missingProperty: "wrap" }, message: "must have required property 'wrap'" };
              if (vErrors === null) {
                vErrors = [err120];
              } else {
                vErrors.push(err120);
              }
              errors++;
            }
            if (data50.wrap !== void 0) {
              if (false !== data50.wrap) {
                const err121 = { instancePath: instancePath + "/with/wrap", schemaPath: "#/allOf/12/then/properties/with/then/properties/wrap/const", keyword: "const", params: { allowedValue: false }, message: "must be equal to constant" };
                if (vErrors === null) {
                  vErrors = [err121];
                } else {
                  vErrors.push(err121);
                }
                errors++;
              }
            }
          }
          var _valid17 = _errs169 === errors;
          valid67 = _valid17;
          if (valid67) {
            var props11 = {};
            props11.wrap = true;
          }
        }
        if (!valid67) {
          const err122 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/12/then/properties/with/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
          if (vErrors === null) {
            vErrors = [err122];
          } else {
            vErrors.push(err122);
          }
          errors++;
        }
      }
    }
    var _valid16 = _errs159 === errors;
    valid64 = _valid16;
    if (valid64) {
      var props12 = {};
      props12.with = true;
      props12.run = true;
    }
  }
  if (!valid64) {
    const err123 = { instancePath, schemaPath: "#/allOf/12/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err123];
    } else {
      vErrors.push(err123);
    }
    errors++;
  }
  if (props0 !== true && props12 !== void 0) {
    if (props12 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props12);
    }
  }
  const _errs172 = errors;
  let valid70 = true;
  const _errs173 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing23;
    if (data.refresh === void 0 && (missing23 = "refresh")) {
      const err124 = {};
      if (vErrors === null) {
        vErrors = [err124];
      } else {
        vErrors.push(err124);
      }
      errors++;
    }
  }
  var _valid19 = _errs173 === errors;
  errors = _errs172;
  if (vErrors !== null) {
    if (_errs172) {
      vErrors.length = _errs172;
    } else {
      vErrors = null;
    }
  }
  if (_valid19) {
    const _errs174 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.on === void 0) {
        const err125 = { instancePath, schemaPath: "#/allOf/13/then/required", keyword: "required", params: { missingProperty: "on" }, message: "must have required property 'on'" };
        if (vErrors === null) {
          vErrors = [err125];
        } else {
          vErrors.push(err125);
        }
        errors++;
      }
      if (data.run === void 0) {
        const err126 = { instancePath, schemaPath: "#/allOf/13/then/required", keyword: "required", params: { missingProperty: "run" }, message: "must have required property 'run'" };
        if (vErrors === null) {
          vErrors = [err126];
        } else {
          vErrors.push(err126);
        }
        errors++;
      }
      if (data.with === void 0) {
        const err127 = { instancePath, schemaPath: "#/allOf/13/then/required", keyword: "required", params: { missingProperty: "with" }, message: "must have required property 'with'" };
        if (vErrors === null) {
          vErrors = [err127];
        } else {
          vErrors.push(err127);
        }
        errors++;
      }
      if (data.on !== void 0) {
        if ("session_start" !== data.on) {
          const err128 = { instancePath: instancePath + "/on", schemaPath: "#/allOf/13/then/properties/on/const", keyword: "const", params: { allowedValue: "session_start" }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err128];
          } else {
            vErrors.push(err128);
          }
          errors++;
        }
      }
      if (data.run !== void 0) {
        if ("core_context" !== data.run) {
          const err129 = { instancePath: instancePath + "/run", schemaPath: "#/allOf/13/then/properties/run/const", keyword: "const", params: { allowedValue: "core_context" }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err129];
          } else {
            vErrors.push(err129);
          }
          errors++;
        }
      }
      if (data.with !== void 0) {
        let data54 = data.with;
        if (data54 && typeof data54 == "object" && !Array.isArray(data54)) {
          if (data54.message === void 0) {
            const err130 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/13/then/properties/with/required", keyword: "required", params: { missingProperty: "message" }, message: "must have required property 'message'" };
            if (vErrors === null) {
              vErrors = [err130];
            } else {
              vErrors.push(err130);
            }
            errors++;
          }
        }
      }
    }
    var _valid19 = _errs174 === errors;
    valid70 = _valid19;
    if (valid70) {
      var props13 = {};
      props13.on = true;
      props13.run = true;
      props13.with = true;
    }
  }
  if (!valid70) {
    const err131 = { instancePath, schemaPath: "#/allOf/13/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err131];
    } else {
      vErrors.push(err131);
    }
    errors++;
  }
  if (props0 !== true && props13 !== void 0) {
    if (props13 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props13);
    }
  }
  const _errs179 = errors;
  let valid72 = true;
  const _errs180 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing24;
    if (data.run === void 0 && (missing24 = "run")) {
      const err132 = {};
      if (vErrors === null) {
        vErrors = [err132];
      } else {
        vErrors.push(err132);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_context" !== data.run) {
          const err133 = {};
          if (vErrors === null) {
            vErrors = [err133];
          } else {
            vErrors.push(err133);
          }
          errors++;
        }
      }
    }
  }
  var _valid20 = _errs180 === errors;
  errors = _errs179;
  if (vErrors !== null) {
    if (_errs179) {
      vErrors.length = _errs179;
    } else {
      vErrors = null;
    }
  }
  if (_valid20) {
    const _errs182 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with !== void 0) {
        let data56 = data.with;
        const _errs184 = errors;
        const _errs185 = errors;
        const _errs186 = errors;
        let valid76 = false;
        const _errs187 = errors;
        if (data56 && typeof data56 == "object" && !Array.isArray(data56)) {
          let missing25;
          if (data56.transient === void 0 && (missing25 = "transient") || data56.join === void 0 && (missing25 = "join")) {
            const err134 = {};
            if (vErrors === null) {
              vErrors = [err134];
            } else {
              vErrors.push(err134);
            }
            errors++;
          }
        }
        var _valid21 = _errs187 === errors;
        valid76 = valid76 || _valid21;
        const _errs188 = errors;
        if (data56 && typeof data56 == "object" && !Array.isArray(data56)) {
          let missing26;
          if (data56.transient === void 0 && (missing26 = "transient") || data56.lead === void 0 && (missing26 = "lead")) {
            const err135 = {};
            if (vErrors === null) {
              vErrors = [err135];
            } else {
              vErrors.push(err135);
            }
            errors++;
          }
        }
        var _valid21 = _errs188 === errors;
        valid76 = valid76 || _valid21;
        const _errs189 = errors;
        if (data56 && typeof data56 == "object" && !Array.isArray(data56)) {
          let missing27;
          if (data56.before === void 0 && (missing27 = "before") || data56.join === void 0 && (missing27 = "join")) {
            const err136 = {};
            if (vErrors === null) {
              vErrors = [err136];
            } else {
              vErrors.push(err136);
            }
            errors++;
          }
        }
        var _valid21 = _errs189 === errors;
        valid76 = valid76 || _valid21;
        const _errs190 = errors;
        if (data56 && typeof data56 == "object" && !Array.isArray(data56)) {
          let missing28;
          if (data56.before === void 0 && (missing28 = "before") || data56.lead === void 0 && (missing28 = "lead")) {
            const err137 = {};
            if (vErrors === null) {
              vErrors = [err137];
            } else {
              vErrors.push(err137);
            }
            errors++;
          }
        }
        var _valid21 = _errs190 === errors;
        valid76 = valid76 || _valid21;
        if (!valid76) {
          const err138 = {};
          if (vErrors === null) {
            vErrors = [err138];
          } else {
            vErrors.push(err138);
          }
          errors++;
        } else {
          errors = _errs186;
          if (vErrors !== null) {
            if (_errs186) {
              vErrors.length = _errs186;
            } else {
              vErrors = null;
            }
          }
        }
        var valid75 = _errs185 === errors;
        if (valid75) {
          const err139 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/14/then/properties/with/not", keyword: "not", params: {}, message: "must NOT be valid" };
          if (vErrors === null) {
            vErrors = [err139];
          } else {
            vErrors.push(err139);
          }
          errors++;
        } else {
          errors = _errs184;
          if (vErrors !== null) {
            if (_errs184) {
              vErrors.length = _errs184;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
    var _valid20 = _errs182 === errors;
    valid72 = _valid20;
    if (valid72) {
      var props14 = {};
      props14.with = true;
      props14.run = true;
    }
  }
  if (!valid72) {
    const err140 = { instancePath, schemaPath: "#/allOf/14/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err140];
    } else {
      vErrors.push(err140);
    }
    errors++;
  }
  if (props0 !== true && props14 !== void 0) {
    if (props14 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props14);
    }
  }
  const _errs192 = errors;
  let valid77 = true;
  const _errs193 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing29;
    if (data.on === void 0 && (missing29 = "on")) {
      const err141 = {};
      if (vErrors === null) {
        vErrors = [err141];
      } else {
        vErrors.push(err141);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        let data57 = data.on;
        const _errs195 = errors;
        const _errs196 = errors;
        if (!(data57 === "pre_request" || data57 === "post_response" || data57 === "stop")) {
          const err142 = {};
          if (vErrors === null) {
            vErrors = [err142];
          } else {
            vErrors.push(err142);
          }
          errors++;
        }
        var valid79 = _errs196 === errors;
        if (valid79) {
          const err143 = {};
          if (vErrors === null) {
            vErrors = [err143];
          } else {
            vErrors.push(err143);
          }
          errors++;
        } else {
          errors = _errs195;
          if (vErrors !== null) {
            if (_errs195) {
              vErrors.length = _errs195;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
  }
  var _valid22 = _errs193 === errors;
  errors = _errs192;
  if (vErrors !== null) {
    if (_errs192) {
      vErrors.length = _errs192;
    } else {
      vErrors = null;
    }
  }
  if (_valid22) {
    const _errs197 = errors;
    const _errs198 = errors;
    const _errs199 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      let missing30;
      if (data.cut === void 0 && (missing30 = "cut")) {
        const err144 = {};
        if (vErrors === null) {
          vErrors = [err144];
        } else {
          vErrors.push(err144);
        }
        errors++;
      }
    }
    var valid80 = _errs199 === errors;
    if (valid80) {
      const err145 = { instancePath, schemaPath: "#/allOf/15/then/not", keyword: "not", params: {}, message: "must NOT be valid" };
      if (vErrors === null) {
        vErrors = [err145];
      } else {
        vErrors.push(err145);
      }
      errors++;
    } else {
      errors = _errs198;
      if (vErrors !== null) {
        if (_errs198) {
          vErrors.length = _errs198;
        } else {
          vErrors = null;
        }
      }
    }
    var _valid22 = _errs197 === errors;
    valid77 = _valid22;
  }
  if (!valid77) {
    const err146 = { instancePath, schemaPath: "#/allOf/15/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err146];
    } else {
      vErrors.push(err146);
    }
    errors++;
  }
  if (props0 !== true) {
    props0 = props0 || {};
    props0.on = true;
  }
  const _errs201 = errors;
  let valid81 = true;
  const _errs202 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing31;
    if (data.on === void 0 && (missing31 = "on")) {
      const err147 = {};
      if (vErrors === null) {
        vErrors = [err147];
      } else {
        vErrors.push(err147);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        let data58 = data.on;
        const _errs204 = errors;
        const _errs205 = errors;
        if (!(data58 === "pre_request" || data58 === "post_response" || data58 === "stop")) {
          const err148 = {};
          if (vErrors === null) {
            vErrors = [err148];
          } else {
            vErrors.push(err148);
          }
          errors++;
        }
        var valid83 = _errs205 === errors;
        if (valid83) {
          const err149 = {};
          if (vErrors === null) {
            vErrors = [err149];
          } else {
            vErrors.push(err149);
          }
          errors++;
        } else {
          errors = _errs204;
          if (vErrors !== null) {
            if (_errs204) {
              vErrors.length = _errs204;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
  }
  var _valid23 = _errs202 === errors;
  errors = _errs201;
  if (vErrors !== null) {
    if (_errs201) {
      vErrors.length = _errs201;
    } else {
      vErrors = null;
    }
  }
  if (_valid23) {
    const _errs206 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.when !== void 0) {
        let data59 = data.when;
        const _errs208 = errors;
        const _errs209 = errors;
        const _errs210 = errors;
        let valid86 = false;
        const _errs211 = errors;
        if (errors === _errs211) {
          if (data59 && typeof data59 == "object" && !Array.isArray(data59)) {
            let missing32;
            if (data59.count === void 0 && (missing32 = "count")) {
              const err150 = {};
              if (vErrors === null) {
                vErrors = [err150];
              } else {
                vErrors.push(err150);
              }
              errors++;
            } else {
              if (data59.count !== void 0) {
                if ("tokens" !== data59.count) {
                  const err151 = {};
                  if (vErrors === null) {
                    vErrors = [err151];
                  } else {
                    vErrors.push(err151);
                  }
                  errors++;
                }
              }
            }
          } else {
            const err152 = {};
            if (vErrors === null) {
              vErrors = [err152];
            } else {
              vErrors.push(err152);
            }
            errors++;
          }
        }
        var _valid24 = _errs211 === errors;
        valid86 = valid86 || _valid24;
        if (_valid24) {
          var props15 = {};
          props15.count = true;
        }
        const _errs214 = errors;
        if (errors === _errs214) {
          if (Array.isArray(data59)) {
            const _errs216 = errors;
            const len1 = data59.length;
            for (let i2 = 0; i2 < len1; i2++) {
              let data61 = data59[i2];
              const _errs217 = errors;
              if (errors === _errs217) {
                if (data61 && typeof data61 == "object" && !Array.isArray(data61)) {
                  let missing33;
                  if (data61.count === void 0 && (missing33 = "count")) {
                    const err153 = {};
                    if (vErrors === null) {
                      vErrors = [err153];
                    } else {
                      vErrors.push(err153);
                    }
                    errors++;
                  } else {
                    if (data61.count !== void 0) {
                      if ("tokens" !== data61.count) {
                        const err154 = {};
                        if (vErrors === null) {
                          vErrors = [err154];
                        } else {
                          vErrors.push(err154);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err155 = {};
                  if (vErrors === null) {
                    vErrors = [err155];
                  } else {
                    vErrors.push(err155);
                  }
                  errors++;
                }
              }
              var valid88 = _errs217 === errors;
              if (valid88) {
                break;
              }
            }
            if (!valid88) {
              const err156 = {};
              if (vErrors === null) {
                vErrors = [err156];
              } else {
                vErrors.push(err156);
              }
              errors++;
            } else {
              errors = _errs216;
              if (vErrors !== null) {
                if (_errs216) {
                  vErrors.length = _errs216;
                } else {
                  vErrors = null;
                }
              }
            }
          } else {
            const err157 = {};
            if (vErrors === null) {
              vErrors = [err157];
            } else {
              vErrors.push(err157);
            }
            errors++;
          }
        }
        var _valid24 = _errs214 === errors;
        valid86 = valid86 || _valid24;
        if (!valid86) {
          const err158 = {};
          if (vErrors === null) {
            vErrors = [err158];
          } else {
            vErrors.push(err158);
          }
          errors++;
        } else {
          errors = _errs210;
          if (vErrors !== null) {
            if (_errs210) {
              vErrors.length = _errs210;
            } else {
              vErrors = null;
            }
          }
        }
        var valid85 = _errs209 === errors;
        if (valid85) {
          const err159 = { instancePath: instancePath + "/when", schemaPath: "#/allOf/16/then/properties/when/not", keyword: "not", params: {}, message: "must NOT be valid" };
          if (vErrors === null) {
            vErrors = [err159];
          } else {
            vErrors.push(err159);
          }
          errors++;
        } else {
          errors = _errs208;
          if (vErrors !== null) {
            if (_errs208) {
              vErrors.length = _errs208;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
    var _valid23 = _errs206 === errors;
    valid81 = _valid23;
    if (valid81) {
      var props16 = {};
      props16.when = true;
      props16.on = true;
    }
  }
  if (!valid81) {
    const err160 = { instancePath, schemaPath: "#/allOf/16/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err160];
    } else {
      vErrors.push(err160);
    }
    errors++;
  }
  if (props0 !== true && props16 !== void 0) {
    if (props16 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props16);
    }
  }
  const _errs221 = errors;
  let valid90 = true;
  const _errs222 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing34;
    if (data.on === void 0 && (missing34 = "on")) {
      const err161 = {};
      if (vErrors === null) {
        vErrors = [err161];
      } else {
        vErrors.push(err161);
      }
      errors++;
    } else {
      if (data.on !== void 0) {
        let data63 = data.on;
        const _errs224 = errors;
        const _errs225 = errors;
        if (!(data63 === "pre_request" || data63 === "post_response" || data63 === "stop" || data63 === "post_tool")) {
          const err162 = {};
          if (vErrors === null) {
            vErrors = [err162];
          } else {
            vErrors.push(err162);
          }
          errors++;
        }
        var valid92 = _errs225 === errors;
        if (valid92) {
          const err163 = {};
          if (vErrors === null) {
            vErrors = [err163];
          } else {
            vErrors.push(err163);
          }
          errors++;
        } else {
          errors = _errs224;
          if (vErrors !== null) {
            if (_errs224) {
              vErrors.length = _errs224;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
  }
  var _valid25 = _errs222 === errors;
  errors = _errs221;
  if (vErrors !== null) {
    if (_errs221) {
      vErrors.length = _errs221;
    } else {
      vErrors = null;
    }
  }
  if (_valid25) {
    const _errs226 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.when !== void 0) {
        let data64 = data.when;
        const _errs228 = errors;
        const _errs229 = errors;
        const _errs230 = errors;
        let valid95 = false;
        const _errs231 = errors;
        if (errors === _errs231) {
          if (data64 && typeof data64 == "object" && !Array.isArray(data64)) {
            let missing35;
            if (data64.count === void 0 && (missing35 = "count")) {
              const err164 = {};
              if (vErrors === null) {
                vErrors = [err164];
              } else {
                vErrors.push(err164);
              }
              errors++;
            } else {
              if (data64.count !== void 0) {
                if ("messages" !== data64.count) {
                  const err165 = {};
                  if (vErrors === null) {
                    vErrors = [err165];
                  } else {
                    vErrors.push(err165);
                  }
                  errors++;
                }
              }
            }
          } else {
            const err166 = {};
            if (vErrors === null) {
              vErrors = [err166];
            } else {
              vErrors.push(err166);
            }
            errors++;
          }
        }
        var _valid26 = _errs231 === errors;
        valid95 = valid95 || _valid26;
        if (_valid26) {
          var props17 = {};
          props17.count = true;
        }
        const _errs234 = errors;
        if (errors === _errs234) {
          if (Array.isArray(data64)) {
            const _errs236 = errors;
            const len2 = data64.length;
            for (let i3 = 0; i3 < len2; i3++) {
              let data66 = data64[i3];
              const _errs237 = errors;
              if (errors === _errs237) {
                if (data66 && typeof data66 == "object" && !Array.isArray(data66)) {
                  let missing36;
                  if (data66.count === void 0 && (missing36 = "count")) {
                    const err167 = {};
                    if (vErrors === null) {
                      vErrors = [err167];
                    } else {
                      vErrors.push(err167);
                    }
                    errors++;
                  } else {
                    if (data66.count !== void 0) {
                      if ("messages" !== data66.count) {
                        const err168 = {};
                        if (vErrors === null) {
                          vErrors = [err168];
                        } else {
                          vErrors.push(err168);
                        }
                        errors++;
                      }
                    }
                  }
                } else {
                  const err169 = {};
                  if (vErrors === null) {
                    vErrors = [err169];
                  } else {
                    vErrors.push(err169);
                  }
                  errors++;
                }
              }
              var valid97 = _errs237 === errors;
              if (valid97) {
                break;
              }
            }
            if (!valid97) {
              const err170 = {};
              if (vErrors === null) {
                vErrors = [err170];
              } else {
                vErrors.push(err170);
              }
              errors++;
            } else {
              errors = _errs236;
              if (vErrors !== null) {
                if (_errs236) {
                  vErrors.length = _errs236;
                } else {
                  vErrors = null;
                }
              }
            }
          } else {
            const err171 = {};
            if (vErrors === null) {
              vErrors = [err171];
            } else {
              vErrors.push(err171);
            }
            errors++;
          }
        }
        var _valid26 = _errs234 === errors;
        valid95 = valid95 || _valid26;
        if (!valid95) {
          const err172 = {};
          if (vErrors === null) {
            vErrors = [err172];
          } else {
            vErrors.push(err172);
          }
          errors++;
        } else {
          errors = _errs230;
          if (vErrors !== null) {
            if (_errs230) {
              vErrors.length = _errs230;
            } else {
              vErrors = null;
            }
          }
        }
        var valid94 = _errs229 === errors;
        if (valid94) {
          const err173 = { instancePath: instancePath + "/when", schemaPath: "#/allOf/17/then/properties/when/not", keyword: "not", params: {}, message: "must NOT be valid" };
          if (vErrors === null) {
            vErrors = [err173];
          } else {
            vErrors.push(err173);
          }
          errors++;
        } else {
          errors = _errs228;
          if (vErrors !== null) {
            if (_errs228) {
              vErrors.length = _errs228;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
    var _valid25 = _errs226 === errors;
    valid90 = _valid25;
    if (valid90) {
      var props18 = {};
      props18.when = true;
      props18.on = true;
    }
  }
  if (!valid90) {
    const err174 = { instancePath, schemaPath: "#/allOf/17/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err174];
    } else {
      vErrors.push(err174);
    }
    errors++;
  }
  if (props0 !== true && props18 !== void 0) {
    if (props18 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props18);
    }
  }
  const _errs241 = errors;
  let valid99 = true;
  const _errs242 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing37;
    if (data.run === void 0 && (missing37 = "run")) {
      const err175 = {};
      if (vErrors === null) {
        vErrors = [err175];
      } else {
        vErrors.push(err175);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_end" !== data.run) {
          const err176 = {};
          if (vErrors === null) {
            vErrors = [err176];
          } else {
            vErrors.push(err176);
          }
          errors++;
        }
      }
    }
  }
  var _valid27 = _errs242 === errors;
  errors = _errs241;
  if (vErrors !== null) {
    if (_errs241) {
      vErrors.length = _errs241;
    } else {
      vErrors = null;
    }
  }
  if (_valid27) {
    const _errs244 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.on !== void 0) {
        let data69 = data.on;
        if (!(data69 === "pre_request" || data69 === "post_response" || data69 === "post_tool" || data69 === "stop")) {
          const err177 = { instancePath: instancePath + "/on", schemaPath: "#/allOf/18/then/properties/on/enum", keyword: "enum", params: { allowedValues: schema42.allOf[18].then.properties.on.enum }, message: "must be equal to one of the allowed values" };
          if (vErrors === null) {
            vErrors = [err177];
          } else {
            vErrors.push(err177);
          }
          errors++;
        }
      }
      if (data.with !== void 0) {
        let data70 = data.with;
        if (data70 && typeof data70 == "object" && !Array.isArray(data70)) {
          for (const key6 in data70) {
            if (!(key6 === "text")) {
              const err178 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/18/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key6 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err178];
              } else {
                vErrors.push(err178);
              }
              errors++;
            }
          }
          if (data70.text !== void 0) {
            if (typeof data70.text !== "string") {
              const err179 = { instancePath: instancePath + "/with/text", schemaPath: "#/allOf/18/then/properties/with/properties/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err179];
              } else {
                vErrors.push(err179);
              }
              errors++;
            }
          }
        }
      }
    }
    var _valid27 = _errs244 === errors;
    valid99 = _valid27;
    if (valid99) {
      var props19 = {};
      props19.on = true;
      props19.with = true;
      props19.run = true;
    }
  }
  if (!valid99) {
    const err180 = { instancePath, schemaPath: "#/allOf/18/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err180];
    } else {
      vErrors.push(err180);
    }
    errors++;
  }
  if (props0 !== true && props19 !== void 0) {
    if (props19 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props19);
    }
  }
  const _errs251 = errors;
  let valid103 = true;
  const _errs252 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing38;
    if (data.run === void 0 && (missing38 = "run") || data.on === void 0 && (missing38 = "on")) {
      const err181 = {};
      if (vErrors === null) {
        vErrors = [err181];
      } else {
        vErrors.push(err181);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        const _errs253 = errors;
        if ("core_context" !== data.run) {
          const err182 = {};
          if (vErrors === null) {
            vErrors = [err182];
          } else {
            vErrors.push(err182);
          }
          errors++;
        }
        var valid104 = _errs253 === errors;
      } else {
        var valid104 = true;
      }
      if (valid104) {
        if (data.on !== void 0) {
          const _errs254 = errors;
          const _errs255 = errors;
          const _errs256 = errors;
          if ("user_prompt" !== data.on) {
            const err183 = {};
            if (vErrors === null) {
              vErrors = [err183];
            } else {
              vErrors.push(err183);
            }
            errors++;
          }
          var valid105 = _errs256 === errors;
          if (valid105) {
            const err184 = {};
            if (vErrors === null) {
              vErrors = [err184];
            } else {
              vErrors.push(err184);
            }
            errors++;
          } else {
            errors = _errs255;
            if (vErrors !== null) {
              if (_errs255) {
                vErrors.length = _errs255;
              } else {
                vErrors = null;
              }
            }
          }
          var valid104 = _errs254 === errors;
        } else {
          var valid104 = true;
        }
      }
    }
  }
  var _valid28 = _errs252 === errors;
  errors = _errs251;
  if (vErrors !== null) {
    if (_errs251) {
      vErrors.length = _errs251;
    } else {
      vErrors = null;
    }
  }
  if (_valid28) {
    const _errs257 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with !== void 0) {
        let data74 = data.with;
        const _errs259 = errors;
        const _errs260 = errors;
        if (data74 && typeof data74 == "object" && !Array.isArray(data74)) {
          let missing39;
          if (data74.before === void 0 && (missing39 = "before")) {
            const err185 = {};
            if (vErrors === null) {
              vErrors = [err185];
            } else {
              vErrors.push(err185);
            }
            errors++;
          }
        }
        var valid107 = _errs260 === errors;
        if (valid107) {
          const err186 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/19/then/properties/with/not", keyword: "not", params: {}, message: "must NOT be valid" };
          if (vErrors === null) {
            vErrors = [err186];
          } else {
            vErrors.push(err186);
          }
          errors++;
        } else {
          errors = _errs259;
          if (vErrors !== null) {
            if (_errs259) {
              vErrors.length = _errs259;
            } else {
              vErrors = null;
            }
          }
        }
      }
    }
    var _valid28 = _errs257 === errors;
    valid103 = _valid28;
    if (valid103) {
      var props20 = {};
      props20.with = true;
      props20.run = true;
      props20.on = true;
    }
  }
  if (!valid103) {
    const err187 = { instancePath, schemaPath: "#/allOf/19/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err187];
    } else {
      vErrors.push(err187);
    }
    errors++;
  }
  if (props0 !== true && props20 !== void 0) {
    if (props20 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props20);
    }
  }
  const _errs262 = errors;
  let valid108 = true;
  const _errs263 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing40;
    if (data.run === void 0 && (missing40 = "run")) {
      const err188 = {};
      if (vErrors === null) {
        vErrors = [err188];
      } else {
        vErrors.push(err188);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_replace" !== data.run) {
          const err189 = {};
          if (vErrors === null) {
            vErrors = [err189];
          } else {
            vErrors.push(err189);
          }
          errors++;
        }
      }
    }
  }
  var _valid29 = _errs263 === errors;
  errors = _errs262;
  if (vErrors !== null) {
    if (_errs262) {
      vErrors.length = _errs262;
    } else {
      vErrors = null;
    }
  }
  if (_valid29) {
    const _errs265 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.with === void 0) {
        const err190 = { instancePath, schemaPath: "#/allOf/20/then/required", keyword: "required", params: { missingProperty: "with" }, message: "must have required property 'with'" };
        if (vErrors === null) {
          vErrors = [err190];
        } else {
          vErrors.push(err190);
        }
        errors++;
      }
      if (data.on !== void 0) {
        if ("user_prompt" !== data.on) {
          const err191 = { instancePath: instancePath + "/on", schemaPath: "#/allOf/20/then/properties/on/const", keyword: "const", params: { allowedValue: "user_prompt" }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err191];
          } else {
            vErrors.push(err191);
          }
          errors++;
        }
      }
      if (data.with !== void 0) {
        let data77 = data.with;
        if (data77 && typeof data77 == "object" && !Array.isArray(data77)) {
          if (data77.text === void 0) {
            const err192 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/20/then/properties/with/required", keyword: "required", params: { missingProperty: "text" }, message: "must have required property 'text'" };
            if (vErrors === null) {
              vErrors = [err192];
            } else {
              vErrors.push(err192);
            }
            errors++;
          }
          for (const key7 in data77) {
            if (!(key7 === "text" || key7 === "key")) {
              const err193 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/20/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key7 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err193];
              } else {
                vErrors.push(err193);
              }
              errors++;
            }
          }
          if (data77.text !== void 0) {
            if (typeof data77.text !== "string") {
              const err194 = { instancePath: instancePath + "/with/text", schemaPath: "#/allOf/20/then/properties/with/properties/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err194];
              } else {
                vErrors.push(err194);
              }
              errors++;
            }
          }
          if (data77.key !== void 0) {
            if (typeof data77.key !== "string") {
              const err195 = { instancePath: instancePath + "/with/key", schemaPath: "#/allOf/20/then/properties/with/properties/key/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err195];
              } else {
                vErrors.push(err195);
              }
              errors++;
            }
          }
        }
      }
    }
    var _valid29 = _errs265 === errors;
    valid108 = _valid29;
    if (valid108) {
      var props21 = {};
      props21.on = true;
      props21.with = true;
      props21.run = true;
    }
  }
  if (!valid108) {
    const err196 = { instancePath, schemaPath: "#/allOf/20/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err196];
    } else {
      vErrors.push(err196);
    }
    errors++;
  }
  if (props0 !== true && props21 !== void 0) {
    if (props21 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props21);
    }
  }
  const _errs274 = errors;
  let valid112 = true;
  const _errs275 = errors;
  if (data && typeof data == "object" && !Array.isArray(data)) {
    let missing41;
    if (data.run === void 0 && (missing41 = "run")) {
      const err197 = {};
      if (vErrors === null) {
        vErrors = [err197];
      } else {
        vErrors.push(err197);
      }
      errors++;
    } else {
      if (data.run !== void 0) {
        if ("core_defer" !== data.run) {
          const err198 = {};
          if (vErrors === null) {
            vErrors = [err198];
          } else {
            vErrors.push(err198);
          }
          errors++;
        }
      }
    }
  }
  var _valid30 = _errs275 === errors;
  errors = _errs274;
  if (vErrors !== null) {
    if (_errs274) {
      vErrors.length = _errs274;
    } else {
      vErrors = null;
    }
  }
  if (_valid30) {
    const _errs277 = errors;
    if (data && typeof data == "object" && !Array.isArray(data)) {
      if (data.on !== void 0) {
        if ("pre_tool" !== data.on) {
          const err199 = { instancePath: instancePath + "/on", schemaPath: "#/allOf/21/then/properties/on/const", keyword: "const", params: { allowedValue: "pre_tool" }, message: "must be equal to constant" };
          if (vErrors === null) {
            vErrors = [err199];
          } else {
            vErrors.push(err199);
          }
          errors++;
        }
      }
      if (data.with !== void 0) {
        let data82 = data.with;
        if (data82 && typeof data82 == "object" && !Array.isArray(data82)) {
          for (const key8 in data82) {
            if (!(key8 === "text")) {
              const err200 = { instancePath: instancePath + "/with", schemaPath: "#/allOf/21/then/properties/with/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key8 }, message: "must NOT have additional properties" };
              if (vErrors === null) {
                vErrors = [err200];
              } else {
                vErrors.push(err200);
              }
              errors++;
            }
          }
          if (data82.text !== void 0) {
            if (typeof data82.text !== "string") {
              const err201 = { instancePath: instancePath + "/with/text", schemaPath: "#/allOf/21/then/properties/with/properties/text/type", keyword: "type", params: { type: "string" }, message: "must be string" };
              if (vErrors === null) {
                vErrors = [err201];
              } else {
                vErrors.push(err201);
              }
              errors++;
            }
          }
        }
      }
    }
    var _valid30 = _errs277 === errors;
    valid112 = _valid30;
    if (valid112) {
      var props22 = {};
      props22.on = true;
      props22.with = true;
      props22.run = true;
    }
  }
  if (!valid112) {
    const err202 = { instancePath, schemaPath: "#/allOf/21/if", keyword: "if", params: { failingKeyword: "then" }, message: 'must match "then" schema' };
    if (vErrors === null) {
      vErrors = [err202];
    } else {
      vErrors.push(err202);
    }
    errors++;
  }
  if (props0 !== true && props22 !== void 0) {
    if (props22 === true) {
      props0 = true;
    } else {
      props0 = props0 || {};
      Object.assign(props0, props22);
    }
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.id === void 0) {
      const err203 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "id" }, message: "must have required property 'id'" };
      if (vErrors === null) {
        vErrors = [err203];
      } else {
        vErrors.push(err203);
      }
      errors++;
    }
    if (data.on === void 0) {
      const err204 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "on" }, message: "must have required property 'on'" };
      if (vErrors === null) {
        vErrors = [err204];
      } else {
        vErrors.push(err204);
      }
      errors++;
    }
    if (data.run === void 0) {
      const err205 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "run" }, message: "must have required property 'run'" };
      if (vErrors === null) {
        vErrors = [err205];
      } else {
        vErrors.push(err205);
      }
      errors++;
    }
    for (const key9 in data) {
      if (!func1.call(schema42.properties, key9)) {
        const err206 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key9 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err206];
        } else {
          vErrors.push(err206);
        }
        errors++;
      }
    }
    if (data.id !== void 0) {
      let data84 = data.id;
      if (typeof data84 === "string") {
        if (!pattern17.test(data84)) {
          const err207 = { instancePath: instancePath + "/id", schemaPath: "#/properties/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_.-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_.-]{1,64}$"' };
          if (vErrors === null) {
            vErrors = [err207];
          } else {
            vErrors.push(err207);
          }
          errors++;
        }
      } else {
        const err208 = { instancePath: instancePath + "/id", schemaPath: "#/properties/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err208];
        } else {
          vErrors.push(err208);
        }
        errors++;
      }
    }
    if (data.on !== void 0) {
      let data85 = data.on;
      if (!(data85 === "session_start" || data85 === "user_prompt" || data85 === "pre_request" || data85 === "post_response" || data85 === "pre_check" || data85 === "pre_tool" || data85 === "post_tool" || data85 === "stop" || data85 === "interrupt")) {
        const err209 = { instancePath: instancePath + "/on", schemaPath: "#/properties/on/enum", keyword: "enum", params: { allowedValues: schema42.properties.on.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err209];
        } else {
          vErrors.push(err209);
        }
        errors++;
      }
    }
    if (data.match !== void 0) {
      let data86 = data.match;
      const _errs288 = errors;
      let valid117 = false;
      const _errs289 = errors;
      if ("*" !== data86) {
        const err210 = { instancePath: instancePath + "/match", schemaPath: "#/properties/match/anyOf/0/const", keyword: "const", params: { allowedValue: "*" }, message: "must be equal to constant" };
        if (vErrors === null) {
          vErrors = [err210];
        } else {
          vErrors.push(err210);
        }
        errors++;
      }
      var _valid31 = _errs289 === errors;
      valid117 = valid117 || _valid31;
      const _errs290 = errors;
      if (typeof data86 === "string") {
        if (!pattern4.test(data86)) {
          const err211 = { instancePath: instancePath + "/match", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
          if (vErrors === null) {
            vErrors = [err211];
          } else {
            vErrors.push(err211);
          }
          errors++;
        }
      } else {
        const err212 = { instancePath: instancePath + "/match", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err212];
        } else {
          vErrors.push(err212);
        }
        errors++;
      }
      var _valid31 = _errs290 === errors;
      valid117 = valid117 || _valid31;
      const _errs293 = errors;
      if (Array.isArray(data86)) {
        if (data86.length < 1) {
          const err213 = { instancePath: instancePath + "/match", schemaPath: "#/properties/match/anyOf/2/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err213];
          } else {
            vErrors.push(err213);
          }
          errors++;
        }
        const len3 = data86.length;
        for (let i4 = 0; i4 < len3; i4++) {
          let data87 = data86[i4];
          if (typeof data87 === "string") {
            if (!pattern4.test(data87)) {
              const err214 = { instancePath: instancePath + "/match/" + i4, schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
              if (vErrors === null) {
                vErrors = [err214];
              } else {
                vErrors.push(err214);
              }
              errors++;
            }
          } else {
            const err215 = { instancePath: instancePath + "/match/" + i4, schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err215];
            } else {
              vErrors.push(err215);
            }
            errors++;
          }
        }
      } else {
        const err216 = { instancePath: instancePath + "/match", schemaPath: "#/properties/match/anyOf/2/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err216];
        } else {
          vErrors.push(err216);
        }
        errors++;
      }
      var _valid31 = _errs293 === errors;
      valid117 = valid117 || _valid31;
      if (!valid117) {
        const err217 = { instancePath: instancePath + "/match", schemaPath: "#/properties/match/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err217];
        } else {
          vErrors.push(err217);
        }
        errors++;
      } else {
        errors = _errs288;
        if (vErrors !== null) {
          if (_errs288) {
            vErrors.length = _errs288;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.run !== void 0) {
      let data88 = data.run;
      if (typeof data88 === "string") {
        if (!pattern4.test(data88)) {
          const err218 = { instancePath: instancePath + "/run", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
          if (vErrors === null) {
            vErrors = [err218];
          } else {
            vErrors.push(err218);
          }
          errors++;
        }
      } else {
        const err219 = { instancePath: instancePath + "/run", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err219];
        } else {
          vErrors.push(err219);
        }
        errors++;
      }
    }
    if (data.with !== void 0) {
      let data89 = data.with;
      if (!(data89 && typeof data89 == "object" && !Array.isArray(data89))) {
        const err220 = { instancePath: instancePath + "/with", schemaPath: "#/properties/with/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err220];
        } else {
          vErrors.push(err220);
        }
        errors++;
      }
    }
    if (data.on_failure !== void 0) {
      let data90 = data.on_failure;
      if (!(data90 === "end" || data90 === "skip")) {
        const err221 = { instancePath: instancePath + "/on_failure", schemaPath: "#/properties/on_failure/enum", keyword: "enum", params: { allowedValues: schema42.properties.on_failure.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err221];
        } else {
          vErrors.push(err221);
        }
        errors++;
      }
    }
    if (data.refresh !== void 0) {
      if ("request" !== data.refresh) {
        const err222 = { instancePath: instancePath + "/refresh", schemaPath: "#/properties/refresh/const", keyword: "const", params: { allowedValue: "request" }, message: "must be equal to constant" };
        if (vErrors === null) {
          vErrors = [err222];
        } else {
          vErrors.push(err222);
        }
        errors++;
      }
    }
    if (data.when !== void 0) {
      if (!validate31(data.when, { instancePath: instancePath + "/when", parentData: data, parentDataProperty: "when", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate31.errors : vErrors.concat(validate31.errors);
        errors = vErrors.length;
      }
    }
    if (data.cut !== void 0) {
      let data93 = data.cut;
      const _errs309 = errors;
      let valid124 = false;
      let passing0 = null;
      const _errs310 = errors;
      if (data93 && typeof data93 == "object" && !Array.isArray(data93)) {
        if (data93.tokens === void 0) {
          const err223 = { instancePath: instancePath + "/cut", schemaPath: "#/$defs/cut/oneOf/0/required", keyword: "required", params: { missingProperty: "tokens" }, message: "must have required property 'tokens'" };
          if (vErrors === null) {
            vErrors = [err223];
          } else {
            vErrors.push(err223);
          }
          errors++;
        }
      }
      var _valid32 = _errs310 === errors;
      if (_valid32) {
        valid124 = true;
        passing0 = 0;
      }
      const _errs311 = errors;
      if (data93 && typeof data93 == "object" && !Array.isArray(data93)) {
        if (data93.messages === void 0) {
          const err224 = { instancePath: instancePath + "/cut", schemaPath: "#/$defs/cut/oneOf/1/required", keyword: "required", params: { missingProperty: "messages" }, message: "must have required property 'messages'" };
          if (vErrors === null) {
            vErrors = [err224];
          } else {
            vErrors.push(err224);
          }
          errors++;
        }
      }
      var _valid32 = _errs311 === errors;
      if (_valid32 && valid124) {
        valid124 = false;
        passing0 = [passing0, 1];
      } else {
        if (_valid32) {
          valid124 = true;
          passing0 = 1;
        }
      }
      if (!valid124) {
        const err225 = { instancePath: instancePath + "/cut", schemaPath: "#/$defs/cut/oneOf", keyword: "oneOf", params: { passingSchemas: passing0 }, message: "must match exactly one schema in oneOf" };
        if (vErrors === null) {
          vErrors = [err225];
        } else {
          vErrors.push(err225);
        }
        errors++;
      } else {
        errors = _errs309;
        if (vErrors !== null) {
          if (_errs309) {
            vErrors.length = _errs309;
          } else {
            vErrors = null;
          }
        }
      }
      if (data93 && typeof data93 == "object" && !Array.isArray(data93)) {
        for (const key10 in data93) {
          if (!(key10 === "tokens" || key10 === "messages" || key10 === "at")) {
            const err226 = { instancePath: instancePath + "/cut", schemaPath: "#/$defs/cut/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key10 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err226];
            } else {
              vErrors.push(err226);
            }
            errors++;
          }
        }
        if (data93.tokens !== void 0) {
          let data94 = data93.tokens;
          if (!(typeof data94 == "number" && (!(data94 % 1) && !isNaN(data94)))) {
            const err227 = { instancePath: instancePath + "/cut/tokens", schemaPath: "#/$defs/cut/properties/tokens/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err227];
            } else {
              vErrors.push(err227);
            }
            errors++;
          }
          if (typeof data94 == "number") {
            if (data94 < 1 || isNaN(data94)) {
              const err228 = { instancePath: instancePath + "/cut/tokens", schemaPath: "#/$defs/cut/properties/tokens/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
              if (vErrors === null) {
                vErrors = [err228];
              } else {
                vErrors.push(err228);
              }
              errors++;
            }
          }
        }
        if (data93.messages !== void 0) {
          let data95 = data93.messages;
          if (!(typeof data95 == "number" && (!(data95 % 1) && !isNaN(data95)))) {
            const err229 = { instancePath: instancePath + "/cut/messages", schemaPath: "#/$defs/cut/properties/messages/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err229];
            } else {
              vErrors.push(err229);
            }
            errors++;
          }
          if (typeof data95 == "number") {
            if (data95 < 1 || isNaN(data95)) {
              const err230 = { instancePath: instancePath + "/cut/messages", schemaPath: "#/$defs/cut/properties/messages/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
              if (vErrors === null) {
                vErrors = [err230];
              } else {
                vErrors.push(err230);
              }
              errors++;
            }
          }
        }
        if (data93.at !== void 0) {
          let data96 = data93.at;
          if (!(data96 === "turn" || data96 === "user" || data96 === "any")) {
            const err231 = { instancePath: instancePath + "/cut/at", schemaPath: "#/$defs/cut/properties/at/enum", keyword: "enum", params: { allowedValues: schema66.properties.at.enum }, message: "must be equal to one of the allowed values" };
            if (vErrors === null) {
              vErrors = [err231];
            } else {
              vErrors.push(err231);
            }
            errors++;
          }
        }
      } else {
        const err232 = { instancePath: instancePath + "/cut", schemaPath: "#/$defs/cut/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err232];
        } else {
          vErrors.push(err232);
        }
        errors++;
      }
    }
  } else {
    const err233 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err233];
    } else {
      vErrors.push(err233);
    }
    errors++;
  }
  validate30.errors = vErrors;
  return errors === 0;
}
validate30.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema77 = { "type": "object", "additionalProperties": false, "properties": { "max_tokens": { "$ref": "#/$defs/count" }, "reasoning_effort": { "type": "string" }, "tool_choice": { "enum": ["auto", "none", "required"] }, "tools": { "type": "array", "uniqueItems": true, "items": { "$ref": "#/$defs/id" } }, "temperature": { "type": "number", "minimum": 0 }, "top_p": { "type": "number", "minimum": 0 }, "n": { "type": "integer", "minimum": 1 }, "response_format": { "$ref": "#/$defs/response_format" }, "reply_check": { "$ref": "#/$defs/reply_check" } } };
function validate55(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate55.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.name === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.schema === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "schema" }, message: "must have required property 'schema'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!(key0 === "name" || key0 === "schema" || key0 === "strict")) {
        const err2 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err2];
        } else {
          vErrors.push(err2);
        }
        errors++;
      }
    }
    if (data.name !== void 0) {
      let data0 = data.name;
      if (typeof data0 === "string") {
        if (!pattern4.test(data0)) {
          const err3 = { instancePath: instancePath + "/name", schemaPath: "#/properties/name/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
          if (vErrors === null) {
            vErrors = [err3];
          } else {
            vErrors.push(err3);
          }
          errors++;
        }
      } else {
        const err4 = { instancePath: instancePath + "/name", schemaPath: "#/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.schema !== void 0) {
      if (!validate22(data.schema, { instancePath: instancePath + "/schema", parentData: data, parentDataProperty: "schema", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate22.errors : vErrors.concat(validate22.errors);
        errors = vErrors.length;
      }
    }
    if (data.strict !== void 0) {
      if (typeof data.strict !== "boolean") {
        const err5 = { instancePath: instancePath + "/strict", schemaPath: "#/properties/strict/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
    }
  } else {
    const err6 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err6];
    } else {
      vErrors.push(err6);
    }
    errors++;
  }
  validate55.errors = vErrors;
  return errors === 0;
}
validate55.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema81 = { "type": "object", "additionalProperties": false, "properties": { "schema": { "$ref": "#/$defs/schema" }, "lenient": { "anyOf": [{ "type": "boolean" }, { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "enum": ["fence", "prose", "literals", "quotes", "commas"] } }] } } };
function validate58(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate58.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    for (const key0 in data) {
      if (!(key0 === "schema" || key0 === "lenient")) {
        const err0 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err0];
        } else {
          vErrors.push(err0);
        }
        errors++;
      }
    }
    if (data.schema !== void 0) {
      if (!validate22(data.schema, { instancePath: instancePath + "/schema", parentData: data, parentDataProperty: "schema", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate22.errors : vErrors.concat(validate22.errors);
        errors = vErrors.length;
      }
    }
    if (data.lenient !== void 0) {
      let data1 = data.lenient;
      const _errs4 = errors;
      let valid1 = false;
      const _errs5 = errors;
      if (typeof data1 !== "boolean") {
        const err1 = { instancePath: instancePath + "/lenient", schemaPath: "#/properties/lenient/anyOf/0/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
      var _valid0 = _errs5 === errors;
      valid1 = valid1 || _valid0;
      const _errs7 = errors;
      if (Array.isArray(data1)) {
        if (data1.length < 1) {
          const err2 = { instancePath: instancePath + "/lenient", schemaPath: "#/properties/lenient/anyOf/1/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
        const len0 = data1.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data2 = data1[i0];
          if (!(data2 === "fence" || data2 === "prose" || data2 === "literals" || data2 === "quotes" || data2 === "commas")) {
            const err3 = { instancePath: instancePath + "/lenient/" + i0, schemaPath: "#/properties/lenient/anyOf/1/items/enum", keyword: "enum", params: { allowedValues: schema81.properties.lenient.anyOf[1].items.enum }, message: "must be equal to one of the allowed values" };
            if (vErrors === null) {
              vErrors = [err3];
            } else {
              vErrors.push(err3);
            }
            errors++;
          }
        }
        let i1 = data1.length;
        let j0;
        if (i1 > 1) {
          outer0: for (; i1--; ) {
            for (j0 = i1; j0--; ) {
              if (func0(data1[i1], data1[j0])) {
                const err4 = { instancePath: instancePath + "/lenient", schemaPath: "#/properties/lenient/anyOf/1/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                if (vErrors === null) {
                  vErrors = [err4];
                } else {
                  vErrors.push(err4);
                }
                errors++;
                break outer0;
              }
            }
          }
        }
      } else {
        const err5 = { instancePath: instancePath + "/lenient", schemaPath: "#/properties/lenient/anyOf/1/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err5];
        } else {
          vErrors.push(err5);
        }
        errors++;
      }
      var _valid0 = _errs7 === errors;
      valid1 = valid1 || _valid0;
      if (!valid1) {
        const err6 = { instancePath: instancePath + "/lenient", schemaPath: "#/properties/lenient/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      } else {
        errors = _errs4;
        if (vErrors !== null) {
          if (_errs4) {
            vErrors.length = _errs4;
          } else {
            vErrors = null;
          }
        }
      }
    }
  } else {
    const err7 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err7];
    } else {
      vErrors.push(err7);
    }
    errors++;
  }
  validate58.errors = vErrors;
  return errors === 0;
}
validate58.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate54(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate54.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    for (const key0 in data) {
      if (!func1.call(schema77.properties, key0)) {
        const err0 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err0];
        } else {
          vErrors.push(err0);
        }
        errors++;
      }
    }
    if (data.max_tokens !== void 0) {
      let data0 = data.max_tokens;
      if (!(typeof data0 == "number" && (!(data0 % 1) && !isNaN(data0)))) {
        const err1 = { instancePath: instancePath + "/max_tokens", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err1];
        } else {
          vErrors.push(err1);
        }
        errors++;
      }
      if (typeof data0 == "number") {
        if (data0 < 0 || isNaN(data0)) {
          const err2 = { instancePath: instancePath + "/max_tokens", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err2];
          } else {
            vErrors.push(err2);
          }
          errors++;
        }
      }
    }
    if (data.reasoning_effort !== void 0) {
      if (typeof data.reasoning_effort !== "string") {
        const err3 = { instancePath: instancePath + "/reasoning_effort", schemaPath: "#/properties/reasoning_effort/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.tool_choice !== void 0) {
      let data2 = data.tool_choice;
      if (!(data2 === "auto" || data2 === "none" || data2 === "required")) {
        const err4 = { instancePath: instancePath + "/tool_choice", schemaPath: "#/properties/tool_choice/enum", keyword: "enum", params: { allowedValues: schema77.properties.tool_choice.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.tools !== void 0) {
      let data3 = data.tools;
      if (Array.isArray(data3)) {
        const len0 = data3.length;
        for (let i0 = 0; i0 < len0; i0++) {
          let data4 = data3[i0];
          if (typeof data4 === "string") {
            if (!pattern4.test(data4)) {
              const err5 = { instancePath: instancePath + "/tools/" + i0, schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"' };
              if (vErrors === null) {
                vErrors = [err5];
              } else {
                vErrors.push(err5);
              }
              errors++;
            }
          } else {
            const err6 = { instancePath: instancePath + "/tools/" + i0, schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err6];
            } else {
              vErrors.push(err6);
            }
            errors++;
          }
        }
        let i1 = data3.length;
        let j0;
        if (i1 > 1) {
          outer0: for (; i1--; ) {
            for (j0 = i1; j0--; ) {
              if (func0(data3[i1], data3[j0])) {
                const err7 = { instancePath: instancePath + "/tools", schemaPath: "#/properties/tools/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                if (vErrors === null) {
                  vErrors = [err7];
                } else {
                  vErrors.push(err7);
                }
                errors++;
                break outer0;
              }
            }
          }
        }
      } else {
        const err8 = { instancePath: instancePath + "/tools", schemaPath: "#/properties/tools/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err8];
        } else {
          vErrors.push(err8);
        }
        errors++;
      }
    }
    if (data.temperature !== void 0) {
      let data5 = data.temperature;
      if (typeof data5 == "number") {
        if (data5 < 0 || isNaN(data5)) {
          const err9 = { instancePath: instancePath + "/temperature", schemaPath: "#/properties/temperature/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err9];
          } else {
            vErrors.push(err9);
          }
          errors++;
        }
      } else {
        const err10 = { instancePath: instancePath + "/temperature", schemaPath: "#/properties/temperature/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err10];
        } else {
          vErrors.push(err10);
        }
        errors++;
      }
    }
    if (data.top_p !== void 0) {
      let data6 = data.top_p;
      if (typeof data6 == "number") {
        if (data6 < 0 || isNaN(data6)) {
          const err11 = { instancePath: instancePath + "/top_p", schemaPath: "#/properties/top_p/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
          if (vErrors === null) {
            vErrors = [err11];
          } else {
            vErrors.push(err11);
          }
          errors++;
        }
      } else {
        const err12 = { instancePath: instancePath + "/top_p", schemaPath: "#/properties/top_p/type", keyword: "type", params: { type: "number" }, message: "must be number" };
        if (vErrors === null) {
          vErrors = [err12];
        } else {
          vErrors.push(err12);
        }
        errors++;
      }
    }
    if (data.n !== void 0) {
      let data7 = data.n;
      if (!(typeof data7 == "number" && (!(data7 % 1) && !isNaN(data7)))) {
        const err13 = { instancePath: instancePath + "/n", schemaPath: "#/properties/n/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
        if (vErrors === null) {
          vErrors = [err13];
        } else {
          vErrors.push(err13);
        }
        errors++;
      }
      if (typeof data7 == "number") {
        if (data7 < 1 || isNaN(data7)) {
          const err14 = { instancePath: instancePath + "/n", schemaPath: "#/properties/n/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
          if (vErrors === null) {
            vErrors = [err14];
          } else {
            vErrors.push(err14);
          }
          errors++;
        }
      }
    }
    if (data.response_format !== void 0) {
      if (!validate55(data.response_format, { instancePath: instancePath + "/response_format", parentData: data, parentDataProperty: "response_format", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate55.errors : vErrors.concat(validate55.errors);
        errors = vErrors.length;
      }
    }
    if (data.reply_check !== void 0) {
      if (!validate58(data.reply_check, { instancePath: instancePath + "/reply_check", parentData: data, parentDataProperty: "reply_check", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate58.errors : vErrors.concat(validate58.errors);
        errors = vErrors.length;
      }
    }
  } else {
    const err15 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err15];
    } else {
      vErrors.push(err15);
    }
    errors++;
  }
  validate54.errors = vErrors;
  return errors === 0;
}
validate54.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
var schema83 = { "type": "object", "additionalProperties": false, "properties": { "each": { "type": "array", "minItems": 1, "uniqueItems": true, "items": { "enum": ["task", "answer"] } }, "last": { "type": "integer", "minimum": 1 }, "strip": { "type": "string" } } };
function validate62(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate62.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    for (const key0 in data) {
      if (!(key0 === "history")) {
        const err0 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err0];
        } else {
          vErrors.push(err0);
        }
        errors++;
      }
    }
    if (data.history !== void 0) {
      let data0 = data.history;
      if (data0 && typeof data0 == "object" && !Array.isArray(data0)) {
        for (const key1 in data0) {
          if (!(key1 === "each" || key1 === "last" || key1 === "strip")) {
            const err1 = { instancePath: instancePath + "/history", schemaPath: "#/$defs/session_history/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key1 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err1];
            } else {
              vErrors.push(err1);
            }
            errors++;
          }
        }
        if (data0.each !== void 0) {
          let data1 = data0.each;
          if (Array.isArray(data1)) {
            if (data1.length < 1) {
              const err2 = { instancePath: instancePath + "/history/each", schemaPath: "#/$defs/session_history/properties/each/minItems", keyword: "minItems", params: { limit: 1 }, message: "must NOT have fewer than 1 items" };
              if (vErrors === null) {
                vErrors = [err2];
              } else {
                vErrors.push(err2);
              }
              errors++;
            }
            const len0 = data1.length;
            for (let i0 = 0; i0 < len0; i0++) {
              let data2 = data1[i0];
              if (!(data2 === "task" || data2 === "answer")) {
                const err3 = { instancePath: instancePath + "/history/each/" + i0, schemaPath: "#/$defs/session_history/properties/each/items/enum", keyword: "enum", params: { allowedValues: schema83.properties.each.items.enum }, message: "must be equal to one of the allowed values" };
                if (vErrors === null) {
                  vErrors = [err3];
                } else {
                  vErrors.push(err3);
                }
                errors++;
              }
            }
            let i1 = data1.length;
            let j0;
            if (i1 > 1) {
              outer0: for (; i1--; ) {
                for (j0 = i1; j0--; ) {
                  if (func0(data1[i1], data1[j0])) {
                    const err4 = { instancePath: instancePath + "/history/each", schemaPath: "#/$defs/session_history/properties/each/uniqueItems", keyword: "uniqueItems", params: { i: i1, j: j0 }, message: "must NOT have duplicate items (items ## " + j0 + " and " + i1 + " are identical)" };
                    if (vErrors === null) {
                      vErrors = [err4];
                    } else {
                      vErrors.push(err4);
                    }
                    errors++;
                    break outer0;
                  }
                }
              }
            }
          } else {
            const err5 = { instancePath: instancePath + "/history/each", schemaPath: "#/$defs/session_history/properties/each/type", keyword: "type", params: { type: "array" }, message: "must be array" };
            if (vErrors === null) {
              vErrors = [err5];
            } else {
              vErrors.push(err5);
            }
            errors++;
          }
        }
        if (data0.last !== void 0) {
          let data3 = data0.last;
          if (!(typeof data3 == "number" && (!(data3 % 1) && !isNaN(data3)))) {
            const err6 = { instancePath: instancePath + "/history/last", schemaPath: "#/$defs/session_history/properties/last/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err6];
            } else {
              vErrors.push(err6);
            }
            errors++;
          }
          if (typeof data3 == "number") {
            if (data3 < 1 || isNaN(data3)) {
              const err7 = { instancePath: instancePath + "/history/last", schemaPath: "#/$defs/session_history/properties/last/minimum", keyword: "minimum", params: { comparison: ">=", limit: 1 }, message: "must be >= 1" };
              if (vErrors === null) {
                vErrors = [err7];
              } else {
                vErrors.push(err7);
              }
              errors++;
            }
          }
        }
        if (data0.strip !== void 0) {
          if (typeof data0.strip !== "string") {
            const err8 = { instancePath: instancePath + "/history/strip", schemaPath: "#/$defs/session_history/properties/strip/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err8];
            } else {
              vErrors.push(err8);
            }
            errors++;
          }
        }
      } else {
        const err9 = { instancePath: instancePath + "/history", schemaPath: "#/$defs/session_history/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err9];
        } else {
          vErrors.push(err9);
        }
        errors++;
      }
    }
  } else {
    const err10 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err10];
    } else {
      vErrors.push(err10);
    }
    errors++;
  }
  validate62.errors = vErrors;
  return errors === 0;
}
validate62.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };
function validate20(data, { instancePath = "", parentData, parentDataProperty, rootData = data, dynamicAnchors = {} } = {}) {
  let vErrors = null;
  let errors = 0;
  const evaluated0 = validate20.evaluated;
  if (evaluated0.dynamicProps) {
    evaluated0.props = void 0;
  }
  if (evaluated0.dynamicItems) {
    evaluated0.items = void 0;
  }
  if (data && typeof data == "object" && !Array.isArray(data)) {
    if (data.spec === void 0) {
      const err0 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "spec" }, message: "must have required property 'spec'" };
      if (vErrors === null) {
        vErrors = [err0];
      } else {
        vErrors.push(err0);
      }
      errors++;
    }
    if (data.name === void 0) {
      const err1 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'" };
      if (vErrors === null) {
        vErrors = [err1];
      } else {
        vErrors.push(err1);
      }
      errors++;
    }
    if (data.prompt === void 0) {
      const err2 = { instancePath, schemaPath: "#/required", keyword: "required", params: { missingProperty: "prompt" }, message: "must have required property 'prompt'" };
      if (vErrors === null) {
        vErrors = [err2];
      } else {
        vErrors.push(err2);
      }
      errors++;
    }
    for (const key0 in data) {
      if (!func1.call(schema31.properties, key0)) {
        const err3 = { instancePath, schemaPath: "#/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key0 }, message: "must NOT have additional properties" };
        if (vErrors === null) {
          vErrors = [err3];
        } else {
          vErrors.push(err3);
        }
        errors++;
      }
    }
    if (data.spec !== void 0) {
      if ("harness/0.7.8" !== data.spec) {
        const err4 = { instancePath: instancePath + "/spec", schemaPath: "#/properties/spec/const", keyword: "const", params: { allowedValue: "harness/0.7.8" }, message: "must be equal to constant" };
        if (vErrors === null) {
          vErrors = [err4];
        } else {
          vErrors.push(err4);
        }
        errors++;
      }
    }
    if (data.name !== void 0) {
      let data1 = data.name;
      if (typeof data1 === "string") {
        if (func2(data1) < 1) {
          const err5 = { instancePath: instancePath + "/name", schemaPath: "#/properties/name/minLength", keyword: "minLength", params: { limit: 1 }, message: "must NOT have fewer than 1 characters" };
          if (vErrors === null) {
            vErrors = [err5];
          } else {
            vErrors.push(err5);
          }
          errors++;
        }
      } else {
        const err6 = { instancePath: instancePath + "/name", schemaPath: "#/properties/name/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err6];
        } else {
          vErrors.push(err6);
        }
        errors++;
      }
    }
    if (data.prompt !== void 0) {
      if (typeof data.prompt !== "string") {
        const err7 = { instancePath: instancePath + "/prompt", schemaPath: "#/properties/prompt/type", keyword: "type", params: { type: "string" }, message: "must be string" };
        if (vErrors === null) {
          vErrors = [err7];
        } else {
          vErrors.push(err7);
        }
        errors++;
      }
    }
    if (data.tools !== void 0) {
      let data3 = data.tools;
      if (data3 && typeof data3 == "object" && !Array.isArray(data3)) {
        for (const key1 in data3) {
          const _errs9 = errors;
          if (typeof key1 === "string") {
            if (!pattern4.test(key1)) {
              const err8 = { instancePath: instancePath + "/tools", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"', propertyName: key1 };
              if (vErrors === null) {
                vErrors = [err8];
              } else {
                vErrors.push(err8);
              }
              errors++;
            }
          } else {
            const err9 = { instancePath: instancePath + "/tools", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key1 };
            if (vErrors === null) {
              vErrors = [err9];
            } else {
              vErrors.push(err9);
            }
            errors++;
          }
          const _errs12 = errors;
          let valid3 = false;
          const _errs13 = errors;
          if ("core_spawn" !== key1) {
            const err10 = { instancePath: instancePath + "/tools", schemaPath: "#/properties/tools/propertyNames/anyOf/0/const", keyword: "const", params: { allowedValue: "core_spawn" }, message: "must be equal to constant", propertyName: key1 };
            if (vErrors === null) {
              vErrors = [err10];
            } else {
              vErrors.push(err10);
            }
            errors++;
          }
          var _valid0 = _errs13 === errors;
          valid3 = valid3 || _valid0;
          const _errs14 = errors;
          const _errs15 = errors;
          const _errs16 = errors;
          if (typeof key1 === "string") {
            if (!pattern5.test(key1)) {
              const err11 = {};
              if (vErrors === null) {
                vErrors = [err11];
              } else {
                vErrors.push(err11);
              }
              errors++;
            }
          }
          var valid4 = _errs16 === errors;
          if (valid4) {
            const err12 = { instancePath: instancePath + "/tools", schemaPath: "#/properties/tools/propertyNames/anyOf/1/not", keyword: "not", params: {}, message: "must NOT be valid", propertyName: key1 };
            if (vErrors === null) {
              vErrors = [err12];
            } else {
              vErrors.push(err12);
            }
            errors++;
          } else {
            errors = _errs15;
            if (vErrors !== null) {
              if (_errs15) {
                vErrors.length = _errs15;
              } else {
                vErrors = null;
              }
            }
          }
          var _valid0 = _errs14 === errors;
          valid3 = valid3 || _valid0;
          if (!valid3) {
            const err13 = { instancePath: instancePath + "/tools", schemaPath: "#/properties/tools/propertyNames/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf", propertyName: key1 };
            if (vErrors === null) {
              vErrors = [err13];
            } else {
              vErrors.push(err13);
            }
            errors++;
          } else {
            errors = _errs12;
            if (vErrors !== null) {
              if (_errs12) {
                vErrors.length = _errs12;
              } else {
                vErrors = null;
              }
            }
          }
          var valid1 = _errs9 === errors;
          if (!valid1) {
            const err14 = { instancePath: instancePath + "/tools", schemaPath: "#/properties/tools/propertyNames", keyword: "propertyNames", params: { propertyName: key1 }, message: "property name must be valid" };
            if (vErrors === null) {
              vErrors = [err14];
            } else {
              vErrors.push(err14);
            }
            errors++;
          }
        }
        for (const key2 in data3) {
          if (!(key2 === "core_spawn")) {
            if (!validate21(data3[key2], { instancePath: instancePath + "/tools/" + key2.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data3, parentDataProperty: key2, rootData, dynamicAnchors })) {
              vErrors = vErrors === null ? validate21.errors : vErrors.concat(validate21.errors);
              errors = vErrors.length;
            }
          }
        }
        if (data3.core_spawn !== void 0) {
          let data5 = data3.core_spawn;
          if (data5 && typeof data5 == "object" && !Array.isArray(data5)) {
            for (const key3 in data5) {
              if (!(key3 === "description")) {
                const err15 = { instancePath: instancePath + "/tools/core_spawn", schemaPath: "#/$defs/spawn/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key3 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err15];
                } else {
                  vErrors.push(err15);
                }
                errors++;
              }
            }
            if (data5.description !== void 0) {
              if (typeof data5.description !== "string") {
                const err16 = { instancePath: instancePath + "/tools/core_spawn/description", schemaPath: "#/$defs/spawn/properties/description/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err16];
                } else {
                  vErrors.push(err16);
                }
                errors++;
              }
            }
          } else {
            const err17 = { instancePath: instancePath + "/tools/core_spawn", schemaPath: "#/$defs/spawn/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err17];
            } else {
              vErrors.push(err17);
            }
            errors++;
          }
        }
      } else {
        const err18 = { instancePath: instancePath + "/tools", schemaPath: "#/properties/tools/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err18];
        } else {
          vErrors.push(err18);
        }
        errors++;
      }
    }
    if (data.handlers !== void 0) {
      let data7 = data.handlers;
      if (data7 && typeof data7 == "object" && !Array.isArray(data7)) {
        for (const key4 in data7) {
          const _errs27 = errors;
          if (typeof key4 === "string") {
            if (!pattern4.test(key4)) {
              const err19 = { instancePath: instancePath + "/handlers", schemaPath: "#/$defs/id/pattern", keyword: "pattern", params: { pattern: "^[a-zA-Z0-9_-]{1,64}$" }, message: 'must match pattern "^[a-zA-Z0-9_-]{1,64}$"', propertyName: key4 };
              if (vErrors === null) {
                vErrors = [err19];
              } else {
                vErrors.push(err19);
              }
              errors++;
            }
          } else {
            const err20 = { instancePath: instancePath + "/handlers", schemaPath: "#/$defs/id/type", keyword: "type", params: { type: "string" }, message: "must be string", propertyName: key4 };
            if (vErrors === null) {
              vErrors = [err20];
            } else {
              vErrors.push(err20);
            }
            errors++;
          }
          const _errs30 = errors;
          const _errs31 = errors;
          if (typeof key4 === "string") {
            if (!pattern5.test(key4)) {
              const err21 = {};
              if (vErrors === null) {
                vErrors = [err21];
              } else {
                vErrors.push(err21);
              }
              errors++;
            }
          }
          var valid11 = _errs31 === errors;
          if (valid11) {
            const err22 = { instancePath: instancePath + "/handlers", schemaPath: "#/properties/handlers/propertyNames/not", keyword: "not", params: {}, message: "must NOT be valid", propertyName: key4 };
            if (vErrors === null) {
              vErrors = [err22];
            } else {
              vErrors.push(err22);
            }
            errors++;
          } else {
            errors = _errs30;
            if (vErrors !== null) {
              if (_errs30) {
                vErrors.length = _errs30;
              } else {
                vErrors = null;
              }
            }
          }
          var valid9 = _errs27 === errors;
          if (!valid9) {
            const err23 = { instancePath: instancePath + "/handlers", schemaPath: "#/properties/handlers/propertyNames", keyword: "propertyNames", params: { propertyName: key4 }, message: "property name must be valid" };
            if (vErrors === null) {
              vErrors = [err23];
            } else {
              vErrors.push(err23);
            }
            errors++;
          }
        }
        for (const key5 in data7) {
          if (!validate27(data7[key5], { instancePath: instancePath + "/handlers/" + key5.replace(/~/g, "~0").replace(/\//g, "~1"), parentData: data7, parentDataProperty: key5, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate27.errors : vErrors.concat(validate27.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err24 = { instancePath: instancePath + "/handlers", schemaPath: "#/properties/handlers/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err24];
        } else {
          vErrors.push(err24);
        }
        errors++;
      }
    }
    if (data.hooks !== void 0) {
      let data9 = data.hooks;
      if (Array.isArray(data9)) {
        const len0 = data9.length;
        for (let i0 = 0; i0 < len0; i0++) {
          if (!validate30(data9[i0], { instancePath: instancePath + "/hooks/" + i0, parentData: data9, parentDataProperty: i0, rootData, dynamicAnchors })) {
            vErrors = vErrors === null ? validate30.errors : vErrors.concat(validate30.errors);
            errors = vErrors.length;
          }
        }
      } else {
        const err25 = { instancePath: instancePath + "/hooks", schemaPath: "#/properties/hooks/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err25];
        } else {
          vErrors.push(err25);
        }
        errors++;
      }
    }
    if (data.argument_text !== void 0) {
      let data11 = data.argument_text;
      const _errs38 = errors;
      let valid15 = false;
      const _errs39 = errors;
      if (!(data11 === "model_order" || data11 === "sorted_ascii" || data11 === "as_sent" || data11 === "python_dumps")) {
        const err26 = { instancePath: instancePath + "/argument_text", schemaPath: "#/properties/argument_text/anyOf/0/enum", keyword: "enum", params: { allowedValues: schema31.properties.argument_text.anyOf[0].enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err26];
        } else {
          vErrors.push(err26);
        }
        errors++;
      }
      var _valid1 = _errs39 === errors;
      valid15 = valid15 || _valid1;
      const _errs40 = errors;
      if (data11 && typeof data11 == "object" && !Array.isArray(data11)) {
        if (data11.form === void 0) {
          const err27 = { instancePath: instancePath + "/argument_text", schemaPath: "#/properties/argument_text/anyOf/1/required", keyword: "required", params: { missingProperty: "form" }, message: "must have required property 'form'" };
          if (vErrors === null) {
            vErrors = [err27];
          } else {
            vErrors.push(err27);
          }
          errors++;
        }
        if (data11.ascii === void 0) {
          const err28 = { instancePath: instancePath + "/argument_text", schemaPath: "#/properties/argument_text/anyOf/1/required", keyword: "required", params: { missingProperty: "ascii" }, message: "must have required property 'ascii'" };
          if (vErrors === null) {
            vErrors = [err28];
          } else {
            vErrors.push(err28);
          }
          errors++;
        }
        for (const key6 in data11) {
          if (!(key6 === "form" || key6 === "ascii")) {
            const err29 = { instancePath: instancePath + "/argument_text", schemaPath: "#/properties/argument_text/anyOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key6 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err29];
            } else {
              vErrors.push(err29);
            }
            errors++;
          }
        }
        if (data11.form !== void 0) {
          if ("python_dumps" !== data11.form) {
            const err30 = { instancePath: instancePath + "/argument_text/form", schemaPath: "#/properties/argument_text/anyOf/1/properties/form/const", keyword: "const", params: { allowedValue: "python_dumps" }, message: "must be equal to constant" };
            if (vErrors === null) {
              vErrors = [err30];
            } else {
              vErrors.push(err30);
            }
            errors++;
          }
        }
        if (data11.ascii !== void 0) {
          if (typeof data11.ascii !== "boolean") {
            const err31 = { instancePath: instancePath + "/argument_text/ascii", schemaPath: "#/properties/argument_text/anyOf/1/properties/ascii/type", keyword: "type", params: { type: "boolean" }, message: "must be boolean" };
            if (vErrors === null) {
              vErrors = [err31];
            } else {
              vErrors.push(err31);
            }
            errors++;
          }
        }
      } else {
        const err32 = { instancePath: instancePath + "/argument_text", schemaPath: "#/properties/argument_text/anyOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err32];
        } else {
          vErrors.push(err32);
        }
        errors++;
      }
      var _valid1 = _errs40 === errors;
      valid15 = valid15 || _valid1;
      if (!valid15) {
        const err33 = { instancePath: instancePath + "/argument_text", schemaPath: "#/properties/argument_text/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
        if (vErrors === null) {
          vErrors = [err33];
        } else {
          vErrors.push(err33);
        }
        errors++;
      } else {
        errors = _errs38;
        if (vErrors !== null) {
          if (_errs38) {
            vErrors.length = _errs38;
          } else {
            vErrors = null;
          }
        }
      }
    }
    if (data.host_values !== void 0) {
      let data14 = data.host_values;
      if (Array.isArray(data14)) {
        const len1 = data14.length;
        for (let i1 = 0; i1 < len1; i1++) {
          let data15 = data14[i1];
          const _errs49 = errors;
          let valid19 = false;
          const _errs50 = errors;
          const _errs53 = errors;
          const _errs54 = errors;
          if (!(data15 === "CWD" || data15 === "HOME" || data15 === "DATE" || data15 === "YEAR" || data15 === "TIMEZONE" || data15 === "OS" || data15 === "MODEL" || data15 === "PROVIDER")) {
            const err34 = {};
            if (vErrors === null) {
              vErrors = [err34];
            } else {
              vErrors.push(err34);
            }
            errors++;
          }
          var valid21 = _errs54 === errors;
          if (valid21) {
            const err35 = { instancePath: instancePath + "/host_values/" + i1, schemaPath: "#/$defs/value_name/not", keyword: "not", params: {}, message: "must NOT be valid" };
            if (vErrors === null) {
              vErrors = [err35];
            } else {
              vErrors.push(err35);
            }
            errors++;
          } else {
            errors = _errs53;
            if (vErrors !== null) {
              if (_errs53) {
                vErrors.length = _errs53;
              } else {
                vErrors = null;
              }
            }
          }
          if (typeof data15 === "string") {
            if (!pattern26.test(data15)) {
              const err36 = { instancePath: instancePath + "/host_values/" + i1, schemaPath: "#/$defs/value_name/pattern", keyword: "pattern", params: { pattern: "^[A-Z][A-Z0-9_]*$" }, message: 'must match pattern "^[A-Z][A-Z0-9_]*$"' };
              if (vErrors === null) {
                vErrors = [err36];
              } else {
                vErrors.push(err36);
              }
              errors++;
            }
          } else {
            const err37 = { instancePath: instancePath + "/host_values/" + i1, schemaPath: "#/$defs/value_name/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err37];
            } else {
              vErrors.push(err37);
            }
            errors++;
          }
          var _valid2 = _errs50 === errors;
          valid19 = valid19 || _valid2;
          const _errs55 = errors;
          if (data15 && typeof data15 == "object" && !Array.isArray(data15)) {
            if (data15.name === void 0) {
              const err38 = { instancePath: instancePath + "/host_values/" + i1, schemaPath: "#/properties/host_values/items/anyOf/1/required", keyword: "required", params: { missingProperty: "name" }, message: "must have required property 'name'" };
              if (vErrors === null) {
                vErrors = [err38];
              } else {
                vErrors.push(err38);
              }
              errors++;
            }
            for (const key7 in data15) {
              if (!(key7 === "name" || key7 === "refresh")) {
                const err39 = { instancePath: instancePath + "/host_values/" + i1, schemaPath: "#/properties/host_values/items/anyOf/1/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key7 }, message: "must NOT have additional properties" };
                if (vErrors === null) {
                  vErrors = [err39];
                } else {
                  vErrors.push(err39);
                }
                errors++;
              }
            }
            if (data15.name !== void 0) {
              let data16 = data15.name;
              const _errs61 = errors;
              const _errs62 = errors;
              if (!(data16 === "CWD" || data16 === "HOME" || data16 === "DATE" || data16 === "YEAR" || data16 === "TIMEZONE" || data16 === "OS" || data16 === "MODEL" || data16 === "PROVIDER")) {
                const err40 = {};
                if (vErrors === null) {
                  vErrors = [err40];
                } else {
                  vErrors.push(err40);
                }
                errors++;
              }
              var valid24 = _errs62 === errors;
              if (valid24) {
                const err41 = { instancePath: instancePath + "/host_values/" + i1 + "/name", schemaPath: "#/$defs/value_name/not", keyword: "not", params: {}, message: "must NOT be valid" };
                if (vErrors === null) {
                  vErrors = [err41];
                } else {
                  vErrors.push(err41);
                }
                errors++;
              } else {
                errors = _errs61;
                if (vErrors !== null) {
                  if (_errs61) {
                    vErrors.length = _errs61;
                  } else {
                    vErrors = null;
                  }
                }
              }
              if (typeof data16 === "string") {
                if (!pattern26.test(data16)) {
                  const err42 = { instancePath: instancePath + "/host_values/" + i1 + "/name", schemaPath: "#/$defs/value_name/pattern", keyword: "pattern", params: { pattern: "^[A-Z][A-Z0-9_]*$" }, message: 'must match pattern "^[A-Z][A-Z0-9_]*$"' };
                  if (vErrors === null) {
                    vErrors = [err42];
                  } else {
                    vErrors.push(err42);
                  }
                  errors++;
                }
              } else {
                const err43 = { instancePath: instancePath + "/host_values/" + i1 + "/name", schemaPath: "#/$defs/value_name/type", keyword: "type", params: { type: "string" }, message: "must be string" };
                if (vErrors === null) {
                  vErrors = [err43];
                } else {
                  vErrors.push(err43);
                }
                errors++;
              }
            }
            if (data15.refresh !== void 0) {
              if ("request" !== data15.refresh) {
                const err44 = { instancePath: instancePath + "/host_values/" + i1 + "/refresh", schemaPath: "#/properties/host_values/items/anyOf/1/properties/refresh/const", keyword: "const", params: { allowedValue: "request" }, message: "must be equal to constant" };
                if (vErrors === null) {
                  vErrors = [err44];
                } else {
                  vErrors.push(err44);
                }
                errors++;
              }
            }
          } else {
            const err45 = { instancePath: instancePath + "/host_values/" + i1, schemaPath: "#/properties/host_values/items/anyOf/1/type", keyword: "type", params: { type: "object" }, message: "must be object" };
            if (vErrors === null) {
              vErrors = [err45];
            } else {
              vErrors.push(err45);
            }
            errors++;
          }
          var _valid2 = _errs55 === errors;
          valid19 = valid19 || _valid2;
          if (!valid19) {
            const err46 = { instancePath: instancePath + "/host_values/" + i1, schemaPath: "#/properties/host_values/items/anyOf", keyword: "anyOf", params: {}, message: "must match a schema in anyOf" };
            if (vErrors === null) {
              vErrors = [err46];
            } else {
              vErrors.push(err46);
            }
            errors++;
          } else {
            errors = _errs49;
            if (vErrors !== null) {
              if (_errs49) {
                vErrors.length = _errs49;
              } else {
                vErrors = null;
              }
            }
          }
        }
      } else {
        const err47 = { instancePath: instancePath + "/host_values", schemaPath: "#/properties/host_values/type", keyword: "type", params: { type: "array" }, message: "must be array" };
        if (vErrors === null) {
          vErrors = [err47];
        } else {
          vErrors.push(err47);
        }
        errors++;
      }
    }
    if (data.texts !== void 0) {
      let data18 = data.texts;
      if (data18 && typeof data18 == "object" && !Array.isArray(data18)) {
        for (const key8 in data18) {
          if (!(key8 === "unknown_tool" || key8 === "invalid_arguments" || key8 === "malformed_arguments" || key8 === "tool_error" || key8 === "over_reply_limit" || key8 === "deferred_expired")) {
            const err48 = { instancePath: instancePath + "/texts", schemaPath: "#/properties/texts/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key8 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err48];
            } else {
              vErrors.push(err48);
            }
            errors++;
          }
        }
        if (data18.unknown_tool !== void 0) {
          if (typeof data18.unknown_tool !== "string") {
            const err49 = { instancePath: instancePath + "/texts/unknown_tool", schemaPath: "#/properties/texts/properties/unknown_tool/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err49];
            } else {
              vErrors.push(err49);
            }
            errors++;
          }
        }
        if (data18.invalid_arguments !== void 0) {
          if (typeof data18.invalid_arguments !== "string") {
            const err50 = { instancePath: instancePath + "/texts/invalid_arguments", schemaPath: "#/properties/texts/properties/invalid_arguments/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err50];
            } else {
              vErrors.push(err50);
            }
            errors++;
          }
        }
        if (data18.malformed_arguments !== void 0) {
          if (typeof data18.malformed_arguments !== "string") {
            const err51 = { instancePath: instancePath + "/texts/malformed_arguments", schemaPath: "#/properties/texts/properties/malformed_arguments/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err51];
            } else {
              vErrors.push(err51);
            }
            errors++;
          }
        }
        if (data18.tool_error !== void 0) {
          if (typeof data18.tool_error !== "string") {
            const err52 = { instancePath: instancePath + "/texts/tool_error", schemaPath: "#/properties/texts/properties/tool_error/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err52];
            } else {
              vErrors.push(err52);
            }
            errors++;
          }
        }
        if (data18.over_reply_limit !== void 0) {
          if (typeof data18.over_reply_limit !== "string") {
            const err53 = { instancePath: instancePath + "/texts/over_reply_limit", schemaPath: "#/properties/texts/properties/over_reply_limit/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err53];
            } else {
              vErrors.push(err53);
            }
            errors++;
          }
        }
        if (data18.deferred_expired !== void 0) {
          if (typeof data18.deferred_expired !== "string") {
            const err54 = { instancePath: instancePath + "/texts/deferred_expired", schemaPath: "#/properties/texts/properties/deferred_expired/type", keyword: "type", params: { type: "string" }, message: "must be string" };
            if (vErrors === null) {
              vErrors = [err54];
            } else {
              vErrors.push(err54);
            }
            errors++;
          }
        }
      } else {
        const err55 = { instancePath: instancePath + "/texts", schemaPath: "#/properties/texts/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err55];
        } else {
          vErrors.push(err55);
        }
        errors++;
      }
    }
    if (data.limits !== void 0) {
      let data25 = data.limits;
      if (data25 && typeof data25 == "object" && !Array.isArray(data25)) {
        for (const key9 in data25) {
          if (!(key9 === "max_steps" || key9 === "max_tool_calls" || key9 === "max_depth" || key9 === "max_continues" || key9 === "max_hook_text" || key9 === "timeout_ms" || key9 === "max_context_text")) {
            const err56 = { instancePath: instancePath + "/limits", schemaPath: "#/properties/limits/additionalProperties", keyword: "additionalProperties", params: { additionalProperty: key9 }, message: "must NOT have additional properties" };
            if (vErrors === null) {
              vErrors = [err56];
            } else {
              vErrors.push(err56);
            }
            errors++;
          }
        }
        if (data25.max_steps !== void 0) {
          let data26 = data25.max_steps;
          if (!(typeof data26 == "number" && (!(data26 % 1) && !isNaN(data26)))) {
            const err57 = { instancePath: instancePath + "/limits/max_steps", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err57];
            } else {
              vErrors.push(err57);
            }
            errors++;
          }
          if (typeof data26 == "number") {
            if (data26 < 0 || isNaN(data26)) {
              const err58 = { instancePath: instancePath + "/limits/max_steps", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err58];
              } else {
                vErrors.push(err58);
              }
              errors++;
            }
          }
        }
        if (data25.max_tool_calls !== void 0) {
          let data27 = data25.max_tool_calls;
          if (!(typeof data27 == "number" && (!(data27 % 1) && !isNaN(data27)))) {
            const err59 = { instancePath: instancePath + "/limits/max_tool_calls", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err59];
            } else {
              vErrors.push(err59);
            }
            errors++;
          }
          if (typeof data27 == "number") {
            if (data27 < 0 || isNaN(data27)) {
              const err60 = { instancePath: instancePath + "/limits/max_tool_calls", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err60];
              } else {
                vErrors.push(err60);
              }
              errors++;
            }
          }
        }
        if (data25.max_depth !== void 0) {
          let data28 = data25.max_depth;
          if (!(typeof data28 == "number" && (!(data28 % 1) && !isNaN(data28)))) {
            const err61 = { instancePath: instancePath + "/limits/max_depth", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err61];
            } else {
              vErrors.push(err61);
            }
            errors++;
          }
          if (typeof data28 == "number") {
            if (data28 < 0 || isNaN(data28)) {
              const err62 = { instancePath: instancePath + "/limits/max_depth", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err62];
              } else {
                vErrors.push(err62);
              }
              errors++;
            }
          }
        }
        if (data25.max_continues !== void 0) {
          let data29 = data25.max_continues;
          if (!(typeof data29 == "number" && (!(data29 % 1) && !isNaN(data29)))) {
            const err63 = { instancePath: instancePath + "/limits/max_continues", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err63];
            } else {
              vErrors.push(err63);
            }
            errors++;
          }
          if (typeof data29 == "number") {
            if (data29 < 0 || isNaN(data29)) {
              const err64 = { instancePath: instancePath + "/limits/max_continues", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err64];
              } else {
                vErrors.push(err64);
              }
              errors++;
            }
          }
        }
        if (data25.max_hook_text !== void 0) {
          let data30 = data25.max_hook_text;
          if (!(typeof data30 == "number" && (!(data30 % 1) && !isNaN(data30)))) {
            const err65 = { instancePath: instancePath + "/limits/max_hook_text", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err65];
            } else {
              vErrors.push(err65);
            }
            errors++;
          }
          if (typeof data30 == "number") {
            if (data30 < 0 || isNaN(data30)) {
              const err66 = { instancePath: instancePath + "/limits/max_hook_text", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err66];
              } else {
                vErrors.push(err66);
              }
              errors++;
            }
          }
        }
        if (data25.timeout_ms !== void 0) {
          let data31 = data25.timeout_ms;
          if (!(typeof data31 == "number" && (!(data31 % 1) && !isNaN(data31)))) {
            const err67 = { instancePath: instancePath + "/limits/timeout_ms", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err67];
            } else {
              vErrors.push(err67);
            }
            errors++;
          }
          if (typeof data31 == "number") {
            if (data31 < 0 || isNaN(data31)) {
              const err68 = { instancePath: instancePath + "/limits/timeout_ms", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err68];
              } else {
                vErrors.push(err68);
              }
              errors++;
            }
          }
        }
        if (data25.max_context_text !== void 0) {
          let data32 = data25.max_context_text;
          if (!(typeof data32 == "number" && (!(data32 % 1) && !isNaN(data32)))) {
            const err69 = { instancePath: instancePath + "/limits/max_context_text", schemaPath: "#/$defs/count/type", keyword: "type", params: { type: "integer" }, message: "must be integer" };
            if (vErrors === null) {
              vErrors = [err69];
            } else {
              vErrors.push(err69);
            }
            errors++;
          }
          if (typeof data32 == "number") {
            if (data32 < 0 || isNaN(data32)) {
              const err70 = { instancePath: instancePath + "/limits/max_context_text", schemaPath: "#/$defs/count/minimum", keyword: "minimum", params: { comparison: ">=", limit: 0 }, message: "must be >= 0" };
              if (vErrors === null) {
                vErrors = [err70];
              } else {
                vErrors.push(err70);
              }
              errors++;
            }
          }
        }
      } else {
        const err71 = { instancePath: instancePath + "/limits", schemaPath: "#/properties/limits/type", keyword: "type", params: { type: "object" }, message: "must be object" };
        if (vErrors === null) {
          vErrors = [err71];
        } else {
          vErrors.push(err71);
        }
        errors++;
      }
    }
    if (data.check_arguments !== void 0) {
      let data33 = data.check_arguments;
      if (!(data33 === "schema" || data33 === "required" || data33 === "none")) {
        const err72 = { instancePath: instancePath + "/check_arguments", schemaPath: "#/$defs/check_arguments/enum", keyword: "enum", params: { allowedValues: schema35.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err72];
        } else {
          vErrors.push(err72);
        }
        errors++;
      }
    }
    if (data.name_match !== void 0) {
      let data34 = data.name_match;
      if (!(data34 === "exact" || data34 === "normalized")) {
        const err73 = { instancePath: instancePath + "/name_match", schemaPath: "#/properties/name_match/enum", keyword: "enum", params: { allowedValues: schema31.properties.name_match.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err73];
        } else {
          vErrors.push(err73);
        }
        errors++;
      }
    }
    if (data.name_shown !== void 0) {
      let data35 = data.name_shown;
      if (!(data35 === "model" || data35 === "resolved")) {
        const err74 = { instancePath: instancePath + "/name_shown", schemaPath: "#/properties/name_shown/enum", keyword: "enum", params: { allowedValues: schema31.properties.name_shown.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err74];
        } else {
          vErrors.push(err74);
        }
        errors++;
      }
    }
    if (data.tool_concurrency !== void 0) {
      let data36 = data.tool_concurrency;
      if (!(data36 === "sequential" || data36 === "parallel")) {
        const err75 = { instancePath: instancePath + "/tool_concurrency", schemaPath: "#/properties/tool_concurrency/enum", keyword: "enum", params: { allowedValues: schema31.properties.tool_concurrency.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err75];
        } else {
          vErrors.push(err75);
        }
        errors++;
      }
    }
    if (data.request !== void 0) {
      if (!validate54(data.request, { instancePath: instancePath + "/request", parentData: data, parentDataProperty: "request", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate54.errors : vErrors.concat(validate54.errors);
        errors = vErrors.length;
      }
    }
    if (data.start !== void 0) {
      let data38 = data.start;
      if (!(data38 === "user" || data38 === "request")) {
        const err76 = { instancePath: instancePath + "/start", schemaPath: "#/properties/start/enum", keyword: "enum", params: { allowedValues: schema31.properties.start.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err76];
        } else {
          vErrors.push(err76);
        }
        errors++;
      }
    }
    if (data.session !== void 0) {
      if (!validate62(data.session, { instancePath: instancePath + "/session", parentData: data, parentDataProperty: "session", rootData, dynamicAnchors })) {
        vErrors = vErrors === null ? validate62.errors : vErrors.concat(validate62.errors);
        errors = vErrors.length;
      }
    }
    if (data.tool_order !== void 0) {
      let data40 = data.tool_order;
      if (!(data40 === "member" || data40 === "activation")) {
        const err77 = { instancePath: instancePath + "/tool_order", schemaPath: "#/properties/tool_order/enum", keyword: "enum", params: { allowedValues: schema31.properties.tool_order.enum }, message: "must be equal to one of the allowed values" };
        if (vErrors === null) {
          vErrors = [err77];
        } else {
          vErrors.push(err77);
        }
        errors++;
      }
    }
  } else {
    const err78 = { instancePath, schemaPath: "#/type", keyword: "type", params: { type: "object" }, message: "must be object" };
    if (vErrors === null) {
      vErrors = [err78];
    } else {
      vErrors.push(err78);
    }
    errors++;
  }
  validate20.errors = vErrors;
  return errors === 0;
}
validate20.evaluated = { "props": true, "dynamicProps": false, "dynamicItems": false };

// src/ajv-shim.ts
var MAPS = ["properties", "patternProperties", "$defs", "definitions", "dependentSchemas"];
var LISTS = ["allOf", "anyOf", "oneOf", "prefixItems"];
var ONE = [
  "not",
  "if",
  "then",
  "else",
  "additionalProperties",
  "contains",
  "propertyNames",
  "unevaluatedItems",
  "unevaluatedProperties",
  "additionalItems",
  "items"
];
var isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function withoutFormats(s) {
  if (Array.isArray(s)) return s.map(withoutFormats);
  if (!isObject(s)) return s;
  const out = { ...s };
  if (typeof out.format === "string") delete out.format;
  for (const k of MAPS) {
    if (isObject(out[k])) out[k] = Object.fromEntries(Object.entries(out[k]).map(([n, v]) => [n, withoutFormats(v)]));
  }
  for (const k of LISTS) if (Array.isArray(out[k])) out[k] = out[k].map(withoutFormats);
  for (const k of ONE) if (k in out) out[k] = withoutFormats(out[k]);
  return out;
}
var Ajv2020 = class {
  all;
  constructor(options = {}) {
    this.all = options.allErrors === true;
  }
  compile(schema4) {
    if (isObject(schema4) && typeof schema4.title === "string" && schema4.title.startsWith("Harness file")) return harness_check_default;
    const v = new Validator(withoutFormats(schema4), "2020-12", !this.all);
    const f = ((data) => {
      const r = v.validate(data);
      f.errors = r.valid ? null : r.errors.map((e) => ({ instancePath: e.instanceLocation.replace(/^#/, ""), message: e.error }));
      return r.valid;
    });
    f.errors = null;
    return f;
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/identity.js
var ALIAS = Symbol.for("yaml.alias");
var DOC = Symbol.for("yaml.document");
var MAP = Symbol.for("yaml.map");
var PAIR = Symbol.for("yaml.pair");
var SCALAR = Symbol.for("yaml.scalar");
var SEQ = Symbol.for("yaml.seq");
var NODE_TYPE = Symbol.for("yaml.node.type");
var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
function isCollection(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case MAP:
      case SEQ:
        return true;
    }
  return false;
}
function isNode(node) {
  if (node && typeof node === "object")
    switch (node[NODE_TYPE]) {
      case ALIAS:
      case MAP:
      case SCALAR:
      case SEQ:
        return true;
    }
  return false;
}
var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/visit.js
var BREAK = Symbol("break visit");
var SKIP = Symbol("skip children");
var REMOVE = Symbol("remove node");
function visit(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    visit_(null, node, visitor_, Object.freeze([]));
}
visit.BREAK = BREAK;
visit.SKIP = SKIP;
visit.REMOVE = REMOVE;
function visit_(key2, node, visitor, path) {
  const ctrl = callVisitor(key2, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key2, path, ctrl);
    return visit_(key2, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0; i < node.items.length; ++i) {
        const ci = visit_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = visit_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = visit_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
async function visitAsync(node, visitor) {
  const visitor_ = initVisitor(visitor);
  if (isDocument(node)) {
    const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
    if (cd === REMOVE)
      node.contents = null;
  } else
    await visitAsync_(null, node, visitor_, Object.freeze([]));
}
visitAsync.BREAK = BREAK;
visitAsync.SKIP = SKIP;
visitAsync.REMOVE = REMOVE;
async function visitAsync_(key2, node, visitor, path) {
  const ctrl = await callVisitor(key2, node, visitor, path);
  if (isNode(ctrl) || isPair(ctrl)) {
    replaceNode(key2, path, ctrl);
    return visitAsync_(key2, ctrl, visitor, path);
  }
  if (typeof ctrl !== "symbol") {
    if (isCollection(node)) {
      path = Object.freeze(path.concat(node));
      for (let i = 0; i < node.items.length; ++i) {
        const ci = await visitAsync_(i, node.items[i], visitor, path);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK)
          return BREAK;
        else if (ci === REMOVE) {
          node.items.splice(i, 1);
          i -= 1;
        }
      }
    } else if (isPair(node)) {
      path = Object.freeze(path.concat(node));
      const ck = await visitAsync_("key", node.key, visitor, path);
      if (ck === BREAK)
        return BREAK;
      else if (ck === REMOVE)
        node.key = null;
      const cv = await visitAsync_("value", node.value, visitor, path);
      if (cv === BREAK)
        return BREAK;
      else if (cv === REMOVE)
        node.value = null;
    }
  }
  return ctrl;
}
function initVisitor(visitor) {
  if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
    return Object.assign({
      Alias: visitor.Node,
      Map: visitor.Node,
      Scalar: visitor.Node,
      Seq: visitor.Node
    }, visitor.Value && {
      Map: visitor.Value,
      Scalar: visitor.Value,
      Seq: visitor.Value
    }, visitor.Collection && {
      Map: visitor.Collection,
      Seq: visitor.Collection
    }, visitor);
  }
  return visitor;
}
function callVisitor(key2, node, visitor, path) {
  if (typeof visitor === "function")
    return visitor(key2, node, path);
  if (isMap(node))
    return visitor.Map?.(key2, node, path);
  if (isSeq(node))
    return visitor.Seq?.(key2, node, path);
  if (isPair(node))
    return visitor.Pair?.(key2, node, path);
  if (isScalar(node))
    return visitor.Scalar?.(key2, node, path);
  if (isAlias(node))
    return visitor.Alias?.(key2, node, path);
  return void 0;
}
function replaceNode(key2, path, node) {
  const parent = path[path.length - 1];
  if (isCollection(parent)) {
    parent.items[key2] = node;
  } else if (isPair(parent)) {
    if (key2 === "key")
      parent.key = node;
    else
      parent.value = node;
  } else if (isDocument(parent)) {
    parent.contents = node;
  } else {
    const pt = isAlias(parent) ? "alias" : "scalar";
    throw new Error(`Cannot replace node with ${pt} parent`);
  }
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/doc/directives.js
var escapeChars = {
  "!": "%21",
  ",": "%2C",
  "[": "%5B",
  "]": "%5D",
  "{": "%7B",
  "}": "%7D"
};
var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
var Directives = class _Directives {
  constructor(yaml, tags) {
    this.docStart = null;
    this.docEnd = false;
    this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
    this.tags = Object.assign({}, _Directives.defaultTags, tags);
  }
  clone() {
    const copy = new _Directives(this.yaml, this.tags);
    copy.docStart = this.docStart;
    return copy;
  }
  /**
   * During parsing, get a Directives instance for the current document and
   * update the stream state according to the current version's spec.
   */
  atDocument() {
    const res = new _Directives(this.yaml, this.tags);
    switch (this.yaml.version) {
      case "1.1":
        this.atNextDocument = true;
        break;
      case "1.2":
        this.atNextDocument = false;
        this.yaml = {
          explicit: _Directives.defaultYaml.explicit,
          version: "1.2"
        };
        this.tags = Object.assign({}, _Directives.defaultTags);
        break;
    }
    return res;
  }
  /**
   * @param onError - May be called even if the action was successful
   * @returns `true` on success
   */
  add(line, onError) {
    if (this.atNextDocument) {
      this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
      this.tags = Object.assign({}, _Directives.defaultTags);
      this.atNextDocument = false;
    }
    const parts = line.trim().split(/[ \t]+/);
    const name = parts.shift();
    switch (name) {
      case "%TAG": {
        if (parts.length !== 2) {
          onError(0, "%TAG directive should contain exactly two parts");
          if (parts.length < 2)
            return false;
        }
        const [handle, prefix] = parts;
        this.tags[handle] = prefix;
        return true;
      }
      case "%YAML": {
        this.yaml.explicit = true;
        if (parts.length !== 1) {
          onError(0, "%YAML directive should contain exactly one part");
          return false;
        }
        const [version] = parts;
        if (version === "1.1" || version === "1.2") {
          this.yaml.version = version;
          return true;
        } else {
          const isValid = /^\d+\.\d+$/.test(version);
          onError(6, `Unsupported YAML version ${version}`, isValid);
          return false;
        }
      }
      default:
        onError(0, `Unknown directive ${name}`, true);
        return false;
    }
  }
  /**
   * Resolves a tag, matching handles to those defined in %TAG directives.
   *
   * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
   *   `'!local'` tag, or `null` if unresolvable.
   */
  tagName(source, onError) {
    if (source === "!")
      return "!";
    if (source[0] !== "!") {
      onError(`Not a valid tag: ${source}`);
      return null;
    }
    if (source[1] === "<") {
      const verbatim = source.slice(2, -1);
      if (verbatim === "!" || verbatim === "!!") {
        onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
        return null;
      }
      if (source[source.length - 1] !== ">")
        onError("Verbatim tags must end with a >");
      return verbatim;
    }
    const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
    if (!suffix)
      onError(`The ${source} tag has no suffix`);
    const prefix = this.tags[handle];
    if (prefix) {
      try {
        return prefix + decodeURIComponent(suffix);
      } catch (error) {
        onError(String(error));
        return null;
      }
    }
    if (handle === "!")
      return source;
    onError(`Could not resolve tag: ${source}`);
    return null;
  }
  /**
   * Given a fully resolved tag, returns its printable string form,
   * taking into account current tag prefixes and defaults.
   */
  tagString(tag) {
    for (const [handle, prefix] of Object.entries(this.tags)) {
      if (tag.startsWith(prefix))
        return handle + escapeTagName(tag.substring(prefix.length));
    }
    return tag[0] === "!" ? tag : `!<${tag}>`;
  }
  toString(doc) {
    const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
    const tagEntries = Object.entries(this.tags);
    let tagNames;
    if (doc && tagEntries.length > 0 && isNode(doc.contents)) {
      const tags = {};
      visit(doc.contents, (_key, node) => {
        if (isNode(node) && node.tag)
          tags[node.tag] = true;
      });
      tagNames = Object.keys(tags);
    } else
      tagNames = [];
    for (const [handle, prefix] of tagEntries) {
      if (handle === "!!" && prefix === "tag:yaml.org,2002:")
        continue;
      if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
        lines.push(`%TAG ${handle} ${prefix}`);
    }
    return lines.join("\n");
  }
};
Directives.defaultYaml = { explicit: false, version: "1.2" };
Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/doc/anchors.js
function anchorIsValid(anchor) {
  if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
    const sa = JSON.stringify(anchor);
    const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
    throw new Error(msg);
  }
  return true;
}
function anchorNames(root) {
  const anchors = /* @__PURE__ */ new Set();
  visit(root, {
    Value(_key, node) {
      if (node.anchor)
        anchors.add(node.anchor);
    }
  });
  return anchors;
}
function findNewAnchor(prefix, exclude) {
  for (let i = 1; true; ++i) {
    const name = `${prefix}${i}`;
    if (!exclude.has(name))
      return name;
  }
}
function createNodeAnchors(doc, prefix) {
  const aliasObjects = [];
  const sourceObjects = /* @__PURE__ */ new Map();
  let prevAnchors = null;
  return {
    onAnchor: (source) => {
      aliasObjects.push(source);
      prevAnchors ?? (prevAnchors = anchorNames(doc));
      const anchor = findNewAnchor(prefix, prevAnchors);
      prevAnchors.add(anchor);
      return anchor;
    },
    /**
     * With circular references, the source node is only resolved after all
     * of its child nodes are. This is why anchors are set only after all of
     * the nodes have been created.
     */
    setAnchors: () => {
      for (const source of aliasObjects) {
        const ref = sourceObjects.get(source);
        if (typeof ref === "object" && ref.anchor && (isScalar(ref.node) || isCollection(ref.node))) {
          ref.node.anchor = ref.anchor;
        } else {
          const error = new Error("Failed to resolve repeated object (this should not happen)");
          error.source = source;
          throw error;
        }
      }
    },
    sourceObjects
  };
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/doc/applyReviver.js
function applyReviver(reviver, obj, key2, val) {
  if (val && typeof val === "object") {
    if (Array.isArray(val)) {
      for (let i = 0, len = val.length; i < len; ++i) {
        const v0 = val[i];
        const v1 = applyReviver(reviver, val, String(i), v0);
        if (v1 === void 0)
          delete val[i];
        else if (v1 !== v0)
          val[i] = v1;
      }
    } else if (val instanceof Map) {
      for (const k of Array.from(val.keys())) {
        const v0 = val.get(k);
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === void 0)
          val.delete(k);
        else if (v1 !== v0)
          val.set(k, v1);
      }
    } else if (val instanceof Set) {
      for (const v0 of Array.from(val)) {
        const v1 = applyReviver(reviver, val, v0, v0);
        if (v1 === void 0)
          val.delete(v0);
        else if (v1 !== v0) {
          val.delete(v0);
          val.add(v1);
        }
      }
    } else {
      for (const [k, v0] of Object.entries(val)) {
        const v1 = applyReviver(reviver, val, k, v0);
        if (v1 === void 0)
          delete val[k];
        else if (v1 !== v0)
          val[k] = v1;
      }
    }
  }
  return reviver.call(obj, key2, val);
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/toJS.js
function toJS(value, arg, ctx) {
  if (Array.isArray(value))
    return value.map((v, i) => toJS(v, String(i), ctx));
  if (value && typeof value.toJSON === "function") {
    if (!ctx || !hasAnchor(value))
      return value.toJSON(arg, ctx);
    const data = { aliasCount: 0, count: 1, res: void 0 };
    ctx.anchors.set(value, data);
    ctx.onCreate = (res2) => {
      data.res = res2;
      delete ctx.onCreate;
    };
    const res = value.toJSON(arg, ctx);
    if (ctx.onCreate)
      ctx.onCreate(res);
    return res;
  }
  if (typeof value === "bigint" && !ctx?.keep)
    return Number(value);
  return value;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/Node.js
var NodeBase = class {
  constructor(type) {
    Object.defineProperty(this, NODE_TYPE, { value: type });
  }
  /** Create a copy of this node.  */
  clone() {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /** A plain JavaScript representation of this node. */
  toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    if (!isDocument(doc))
      throw new TypeError("A document argument is required");
    const ctx = {
      anchors: /* @__PURE__ */ new Map(),
      doc,
      keep: true,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this, "", ctx);
    if (typeof onAnchor === "function")
      for (const { count: count2, res: res2 } of ctx.anchors.values())
        onAnchor(res2, count2);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/Alias.js
var Alias = class extends NodeBase {
  constructor(source) {
    super(ALIAS);
    this.source = source;
    Object.defineProperty(this, "tag", {
      set() {
        throw new Error("Alias nodes cannot have tags");
      }
    });
  }
  /**
   * Resolve the value of this alias within `doc`, finding the last
   * instance of the `source` anchor before this node.
   */
  resolve(doc, ctx) {
    if (ctx?.maxAliasCount === 0)
      throw new ReferenceError("Alias resolution is disabled");
    let nodes;
    if (ctx?.aliasResolveCache) {
      nodes = ctx.aliasResolveCache;
    } else {
      nodes = [];
      visit(doc, {
        Node: (_key, node) => {
          if (isAlias(node) || hasAnchor(node))
            nodes.push(node);
        }
      });
      if (ctx)
        ctx.aliasResolveCache = nodes;
    }
    let found = void 0;
    for (const node of nodes) {
      if (node === this)
        break;
      if (node.anchor === this.source)
        found = node;
    }
    return found;
  }
  toJSON(_arg, ctx) {
    if (!ctx)
      return { source: this.source };
    const { anchors, doc, maxAliasCount } = ctx;
    const source = this.resolve(doc, ctx);
    if (!source) {
      const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
      throw new ReferenceError(msg);
    }
    let data = anchors.get(source);
    if (!data) {
      toJS(source, null, ctx);
      data = anchors.get(source);
    }
    if (data?.res === void 0) {
      const msg = "This should not happen: Alias anchor was not resolved?";
      throw new ReferenceError(msg);
    }
    if (maxAliasCount >= 0) {
      data.count += 1;
      if (data.aliasCount === 0)
        data.aliasCount = getAliasCount(doc, source, anchors);
      if (data.count * data.aliasCount > maxAliasCount) {
        const msg = "Excessive alias count indicates a resource exhaustion attack";
        throw new ReferenceError(msg);
      }
    }
    return data.res;
  }
  toString(ctx, _onComment, _onChompKeep) {
    const src = `*${this.source}`;
    if (ctx) {
      anchorIsValid(this.source);
      if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
        const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
        throw new Error(msg);
      }
      if (ctx.implicitKey)
        return `${src} `;
    }
    return src;
  }
};
function getAliasCount(doc, node, anchors) {
  if (isAlias(node)) {
    const source = node.resolve(doc);
    const anchor = anchors && source && anchors.get(source);
    return anchor ? anchor.count * anchor.aliasCount : 0;
  } else if (isCollection(node)) {
    let count2 = 0;
    for (const item of node.items) {
      const c = getAliasCount(doc, item, anchors);
      if (c > count2)
        count2 = c;
    }
    return count2;
  } else if (isPair(node)) {
    const kc = getAliasCount(doc, node.key, anchors);
    const vc = getAliasCount(doc, node.value, anchors);
    return Math.max(kc, vc);
  }
  return 1;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/Scalar.js
var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
var Scalar = class extends NodeBase {
  constructor(value) {
    super(SCALAR);
    this.value = value;
  }
  toJSON(arg, ctx) {
    return ctx?.keep ? this.value : toJS(this.value, arg, ctx);
  }
  toString() {
    return String(this.value);
  }
};
Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
Scalar.PLAIN = "PLAIN";
Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/doc/createNode.js
var defaultTagPrefix = "tag:yaml.org,2002:";
function findTagObject(value, tagName, tags) {
  if (tagName) {
    const match = tags.filter((t) => t.tag === tagName);
    const tagObj = match.find((t) => !t.format) ?? match[0];
    if (!tagObj)
      throw new Error(`Tag ${tagName} not found`);
    return tagObj;
  }
  return tags.find((t) => t.identify?.(value) && !t.format);
}
function createNode(value, tagName, ctx) {
  if (isDocument(value))
    value = value.contents;
  if (isNode(value))
    return value;
  if (isPair(value)) {
    const map2 = ctx.schema[MAP].createNode?.(ctx.schema, null, ctx);
    map2.items.push(value);
    return map2;
  }
  if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
    value = value.valueOf();
  }
  const { aliasDuplicateObjects, onAnchor, onTagObj, schema: schema4, sourceObjects } = ctx;
  let ref = void 0;
  if (aliasDuplicateObjects && value && typeof value === "object") {
    ref = sourceObjects.get(value);
    if (ref) {
      ref.anchor ?? (ref.anchor = onAnchor(value));
      return new Alias(ref.anchor);
    } else {
      ref = { anchor: null, node: null };
      sourceObjects.set(value, ref);
    }
  }
  if (tagName?.startsWith("!!"))
    tagName = defaultTagPrefix + tagName.slice(2);
  let tagObj = findTagObject(value, tagName, schema4.tags);
  if (!tagObj) {
    if (value && typeof value.toJSON === "function") {
      value = value.toJSON();
    }
    if (!value || typeof value !== "object") {
      const node2 = new Scalar(value);
      if (ref)
        ref.node = node2;
      return node2;
    }
    tagObj = value instanceof Map ? schema4[MAP] : Symbol.iterator in Object(value) ? schema4[SEQ] : schema4[MAP];
  }
  if (onTagObj) {
    onTagObj(tagObj);
    delete ctx.onTagObj;
  }
  const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar(value);
  if (tagName)
    node.tag = tagName;
  else if (!tagObj.default)
    node.tag = tagObj.tag;
  if (ref)
    ref.node = node;
  return node;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/Collection.js
function collectionFromPath(schema4, path, value) {
  let v = value;
  for (let i = path.length - 1; i >= 0; --i) {
    const k = path[i];
    if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
      const a = [];
      a[k] = v;
      v = a;
    } else {
      v = /* @__PURE__ */ new Map([[k, v]]);
    }
  }
  return createNode(v, void 0, {
    aliasDuplicateObjects: false,
    keepUndefined: false,
    onAnchor: () => {
      throw new Error("This should not happen, please report a bug.");
    },
    schema: schema4,
    sourceObjects: /* @__PURE__ */ new Map()
  });
}
var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
var Collection = class extends NodeBase {
  constructor(type, schema4) {
    super(type);
    Object.defineProperty(this, "schema", {
      value: schema4,
      configurable: true,
      enumerable: false,
      writable: true
    });
  }
  /**
   * Create a copy of this collection.
   *
   * @param schema - If defined, overwrites the original's schema
   */
  clone(schema4) {
    const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
    if (schema4)
      copy.schema = schema4;
    copy.items = copy.items.map((it) => isNode(it) || isPair(it) ? it.clone(schema4) : it);
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /**
   * Adds a value to the collection. For `!!map` and `!!omap` the value must
   * be a Pair instance or a `{ key, value }` object, which may not have a key
   * that already exists in the map.
   */
  addIn(path, value) {
    if (isEmptyPath(path))
      this.add(value);
    else {
      const [key2, ...rest] = path;
      const node = this.get(key2, true);
      if (isCollection(node))
        node.addIn(rest, value);
      else if (node === void 0 && this.schema)
        this.set(key2, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
    }
  }
  /**
   * Removes a value from the collection.
   * @returns `true` if the item was found and removed.
   */
  deleteIn(path) {
    const [key2, ...rest] = path;
    if (rest.length === 0)
      return this.delete(key2);
    const node = this.get(key2, true);
    if (isCollection(node))
      return node.deleteIn(rest);
    else
      throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
  }
  /**
   * Returns item at `key`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  getIn(path, keepScalar) {
    const [key2, ...rest] = path;
    const node = this.get(key2, true);
    if (rest.length === 0)
      return !keepScalar && isScalar(node) ? node.value : node;
    else
      return isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
  }
  hasAllNullValues(allowScalar) {
    return this.items.every((node) => {
      if (!isPair(node))
        return false;
      const n = node.value;
      return n == null || allowScalar && isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
    });
  }
  /**
   * Checks if the collection includes a value with the key `key`.
   */
  hasIn(path) {
    const [key2, ...rest] = path;
    if (rest.length === 0)
      return this.has(key2);
    const node = this.get(key2, true);
    return isCollection(node) ? node.hasIn(rest) : false;
  }
  /**
   * Sets a value in this collection. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  setIn(path, value) {
    const [key2, ...rest] = path;
    if (rest.length === 0) {
      this.set(key2, value);
    } else {
      const node = this.get(key2, true);
      if (isCollection(node))
        node.setIn(rest, value);
      else if (node === void 0 && this.schema)
        this.set(key2, collectionFromPath(this.schema, rest, value));
      else
        throw new Error(`Expected YAML collection at ${key2}. Remaining path: ${rest}`);
    }
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/stringifyComment.js
var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
function indentComment(comment, indent) {
  if (/^\n+$/.test(comment))
    return comment.substring(1);
  return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
}
var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/foldFlowLines.js
var FOLD_FLOW = "flow";
var FOLD_BLOCK = "block";
var FOLD_QUOTED = "quoted";
function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
  if (!lineWidth || lineWidth < 0)
    return text;
  if (lineWidth < minContentWidth)
    minContentWidth = 0;
  const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
  if (text.length <= endStep)
    return text;
  const folds = [];
  const escapedFolds = {};
  let end = lineWidth - indent.length;
  if (typeof indentAtStart === "number") {
    if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
      folds.push(0);
    else
      end = lineWidth - indentAtStart;
  }
  let split = void 0;
  let prev = void 0;
  let overflow = false;
  let i = -1;
  let escStart = -1;
  let escEnd = -1;
  if (mode === FOLD_BLOCK) {
    i = consumeMoreIndentedLines(text, i, indent.length);
    if (i !== -1)
      end = i + endStep;
  }
  for (let ch; ch = text[i += 1]; ) {
    if (mode === FOLD_QUOTED && ch === "\\") {
      escStart = i;
      switch (text[i + 1]) {
        case "x":
          i += 3;
          break;
        case "u":
          i += 5;
          break;
        case "U":
          i += 9;
          break;
        default:
          i += 1;
      }
      escEnd = i;
    }
    if (ch === "\n") {
      if (mode === FOLD_BLOCK)
        i = consumeMoreIndentedLines(text, i, indent.length);
      end = i + indent.length + endStep;
      split = void 0;
    } else {
      if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
        const next = text[i + 1];
        if (next && next !== " " && next !== "\n" && next !== "	")
          split = i;
      }
      if (i >= end) {
        if (split) {
          folds.push(split);
          end = split + endStep;
          split = void 0;
        } else if (mode === FOLD_QUOTED) {
          while (prev === " " || prev === "	") {
            prev = ch;
            ch = text[i += 1];
            overflow = true;
          }
          const j = i > escEnd + 1 ? i - 2 : escStart - 1;
          if (escapedFolds[j])
            return text;
          folds.push(j);
          escapedFolds[j] = true;
          end = j + endStep;
          split = void 0;
        } else {
          overflow = true;
        }
      }
    }
    prev = ch;
  }
  if (overflow && onOverflow)
    onOverflow();
  if (folds.length === 0)
    return text;
  if (onFold)
    onFold();
  let res = text.slice(0, folds[0]);
  for (let i2 = 0; i2 < folds.length; ++i2) {
    const fold = folds[i2];
    const end2 = folds[i2 + 1] || text.length;
    if (fold === 0)
      res = `
${indent}${text.slice(0, end2)}`;
    else {
      if (mode === FOLD_QUOTED && escapedFolds[fold])
        res += `${text[fold]}\\`;
      res += `
${indent}${text.slice(fold + 1, end2)}`;
    }
  }
  return res;
}
function consumeMoreIndentedLines(text, i, indent) {
  let end = i;
  let start = i + 1;
  let ch = text[start];
  while (ch === " " || ch === "	") {
    if (i < start + indent) {
      ch = text[++i];
    } else {
      do {
        ch = text[++i];
      } while (ch && ch !== "\n");
      end = i;
      start = i + 1;
      ch = text[start];
    }
  }
  return end;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/stringifyString.js
var getFoldOptions = (ctx, isBlock2) => ({
  indentAtStart: isBlock2 ? ctx.indent.length : ctx.indentAtStart,
  lineWidth: ctx.options.lineWidth,
  minContentWidth: ctx.options.minContentWidth
});
var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
function lineLengthOverLimit(str, lineWidth, indentLength) {
  if (!lineWidth || lineWidth < 0)
    return false;
  const limit = lineWidth - indentLength;
  const strLen = str.length;
  if (strLen <= limit)
    return false;
  for (let i = 0, start = 0; i < strLen; ++i) {
    if (str[i] === "\n") {
      if (i - start > limit)
        return true;
      start = i + 1;
      if (strLen - start <= limit)
        return false;
    }
  }
  return true;
}
function doubleQuotedString(value, ctx) {
  const json = JSON.stringify(value);
  if (ctx.options.doubleQuotedAsJSON)
    return json;
  const { implicitKey } = ctx;
  const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  let str = "";
  let start = 0;
  for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
    if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
      str += json.slice(start, i) + "\\ ";
      i += 1;
      start = i;
      ch = "\\";
    }
    if (ch === "\\")
      switch (json[i + 1]) {
        case "u":
          {
            str += json.slice(start, i);
            const code = json.substr(i + 2, 4);
            switch (code) {
              case "0000":
                str += "\\0";
                break;
              case "0007":
                str += "\\a";
                break;
              case "000b":
                str += "\\v";
                break;
              case "001b":
                str += "\\e";
                break;
              case "0085":
                str += "\\N";
                break;
              case "00a0":
                str += "\\_";
                break;
              case "2028":
                str += "\\L";
                break;
              case "2029":
                str += "\\P";
                break;
              default:
                if (code.substr(0, 2) === "00")
                  str += "\\x" + code.substr(2);
                else
                  str += json.substr(i, 6);
            }
            i += 5;
            start = i + 1;
          }
          break;
        case "n":
          if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
            i += 1;
          } else {
            str += json.slice(start, i) + "\n\n";
            while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
              str += "\n";
              i += 2;
            }
            str += indent;
            if (json[i + 2] === " ")
              str += "\\";
            i += 1;
            start = i + 1;
          }
          break;
        default:
          i += 1;
      }
  }
  str = start ? str + json.slice(start) : json;
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_QUOTED, getFoldOptions(ctx, false));
}
function singleQuotedString(value, ctx) {
  if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
    return doubleQuotedString(value, ctx);
  const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
  const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
  return ctx.implicitKey ? res : foldFlowLines(res, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function quotedString(value, ctx) {
  const { singleQuote } = ctx.options;
  let qs;
  if (singleQuote === false)
    qs = doubleQuotedString;
  else {
    const hasDouble = value.includes('"');
    const hasSingle = value.includes("'");
    if (hasDouble && !hasSingle)
      qs = singleQuotedString;
    else if (hasSingle && !hasDouble)
      qs = doubleQuotedString;
    else
      qs = singleQuote ? singleQuotedString : doubleQuotedString;
  }
  return qs(value, ctx);
}
var blockEndNewlines;
try {
  blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
} catch {
  blockEndNewlines = /\n+(?!\n|$)/g;
}
function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
  const { blockQuote, commentString, lineWidth } = ctx.options;
  if (!blockQuote || /\n[\t ]+$/.test(value)) {
    return quotedString(value, ctx);
  }
  const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
  const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.BLOCK_FOLDED ? false : type === Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
  if (!value)
    return literal ? "|\n" : ">\n";
  let chomp;
  let endStart;
  for (endStart = value.length; endStart > 0; --endStart) {
    const ch = value[endStart - 1];
    if (ch !== "\n" && ch !== "	" && ch !== " ")
      break;
  }
  let end = value.substring(endStart);
  const endNlPos = end.indexOf("\n");
  if (endNlPos === -1) {
    chomp = "-";
  } else if (value === end || endNlPos !== end.length - 1) {
    chomp = "+";
    if (onChompKeep)
      onChompKeep();
  } else {
    chomp = "";
  }
  if (end) {
    value = value.slice(0, -end.length);
    if (end[end.length - 1] === "\n")
      end = end.slice(0, -1);
    end = end.replace(blockEndNewlines, `$&${indent}`);
  }
  let startWithSpace = false;
  let startEnd;
  let startNlPos = -1;
  for (startEnd = 0; startEnd < value.length; ++startEnd) {
    const ch = value[startEnd];
    if (ch === " ")
      startWithSpace = true;
    else if (ch === "\n")
      startNlPos = startEnd;
    else
      break;
  }
  let start = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
  if (start) {
    value = value.substring(start.length);
    start = start.replace(/\n+/g, `$&${indent}`);
  }
  const indentSize = indent ? "2" : "1";
  let header = (startWithSpace ? indentSize : "") + chomp;
  if (comment) {
    header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
    if (onComment)
      onComment();
  }
  if (!literal) {
    const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
    let literalFallback = false;
    const foldOptions = getFoldOptions(ctx, true);
    if (blockQuote !== "folded" && type !== Scalar.BLOCK_FOLDED) {
      foldOptions.onOverflow = () => {
        literalFallback = true;
      };
    }
    const body = foldFlowLines(`${start}${foldedValue}${end}`, indent, FOLD_BLOCK, foldOptions);
    if (!literalFallback)
      return `>${header}
${indent}${body}`;
  }
  value = value.replace(/\n+/g, `$&${indent}`);
  return `|${header}
${indent}${start}${value}${end}`;
}
function plainString(item, ctx, onComment, onChompKeep) {
  const { type, value } = item;
  const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
  if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
    return quotedString(value, ctx);
  }
  if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
    return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
  }
  if (!implicitKey && !inFlow && type !== Scalar.PLAIN && value.includes("\n")) {
    return blockString(item, ctx, onComment, onChompKeep);
  }
  if (containsDocumentMarker(value)) {
    if (indent === "") {
      ctx.forceBlockIndent = true;
      return blockString(item, ctx, onComment, onChompKeep);
    } else if (implicitKey && indent === indentStep) {
      return quotedString(value, ctx);
    }
  }
  const str = value.replace(/\n+/g, `$&
${indent}`);
  if (actualString) {
    const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
    const { compat, tags } = ctx.doc.schema;
    if (tags.some(test) || compat?.some(test))
      return quotedString(value, ctx);
  }
  return implicitKey ? str : foldFlowLines(str, indent, FOLD_FLOW, getFoldOptions(ctx, false));
}
function stringifyString(item, ctx, onComment, onChompKeep) {
  const { implicitKey, inFlow } = ctx;
  const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
  let { type } = item;
  if (type !== Scalar.QUOTE_DOUBLE) {
    if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
      type = Scalar.QUOTE_DOUBLE;
  }
  const _stringify = (_type) => {
    switch (_type) {
      case Scalar.BLOCK_FOLDED:
      case Scalar.BLOCK_LITERAL:
        return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
      case Scalar.QUOTE_DOUBLE:
        return doubleQuotedString(ss.value, ctx);
      case Scalar.QUOTE_SINGLE:
        return singleQuotedString(ss.value, ctx);
      case Scalar.PLAIN:
        return plainString(ss, ctx, onComment, onChompKeep);
      default:
        return null;
    }
  };
  let res = _stringify(type);
  if (res === null) {
    const { defaultKeyType, defaultStringType } = ctx.options;
    const t = implicitKey && defaultKeyType || defaultStringType;
    res = _stringify(t);
    if (res === null)
      throw new Error(`Unsupported default string type ${t}`);
  }
  return res;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/stringify.js
function createStringifyContext(doc, options) {
  const opt = Object.assign({
    blockQuote: true,
    commentString: stringifyComment,
    defaultKeyType: null,
    defaultStringType: "PLAIN",
    directives: null,
    doubleQuotedAsJSON: false,
    doubleQuotedMinMultiLineLength: 40,
    falseStr: "false",
    flowCollectionPadding: true,
    indentSeq: true,
    lineWidth: 80,
    minContentWidth: 20,
    nullStr: "null",
    simpleKeys: false,
    singleQuote: null,
    trailingComma: false,
    trueStr: "true",
    verifyAliasOrder: true
  }, doc.schema.toStringOptions, options);
  let inFlow;
  switch (opt.collectionStyle) {
    case "block":
      inFlow = false;
      break;
    case "flow":
      inFlow = true;
      break;
    default:
      inFlow = null;
  }
  return {
    anchors: /* @__PURE__ */ new Set(),
    doc,
    flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
    indent: "",
    indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
    inFlow,
    options: opt
  };
}
function getTagObject(tags, item) {
  if (item.tag) {
    const match = tags.filter((t) => t.tag === item.tag);
    if (match.length > 0)
      return match.find((t) => t.format === item.format) ?? match[0];
  }
  let tagObj = void 0;
  let obj;
  if (isScalar(item)) {
    obj = item.value;
    let match = tags.filter((t) => t.identify?.(obj));
    if (match.length > 1) {
      const testMatch = match.filter((t) => t.test);
      if (testMatch.length > 0)
        match = testMatch;
    }
    tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
  } else {
    obj = item;
    tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
  }
  if (!tagObj) {
    const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
    throw new Error(`Tag not resolved for ${name} value`);
  }
  return tagObj;
}
function stringifyProps(node, tagObj, { anchors, doc }) {
  if (!doc.directives)
    return "";
  const props = [];
  const anchor = (isScalar(node) || isCollection(node)) && node.anchor;
  if (anchor && anchorIsValid(anchor)) {
    anchors.add(anchor);
    props.push(`&${anchor}`);
  }
  const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
  if (tag)
    props.push(doc.directives.tagString(tag));
  return props.join(" ");
}
function stringify(item, ctx, onComment, onChompKeep) {
  if (isPair(item))
    return item.toString(ctx, onComment, onChompKeep);
  if (isAlias(item)) {
    if (ctx.doc.directives)
      return item.toString(ctx);
    if (ctx.resolvedAliases?.has(item)) {
      throw new TypeError(`Cannot stringify circular structure without alias nodes`);
    } else {
      if (ctx.resolvedAliases)
        ctx.resolvedAliases.add(item);
      else
        ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
      item = item.resolve(ctx.doc);
    }
  }
  let tagObj = void 0;
  const node = isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
  tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
  const props = stringifyProps(node, tagObj, ctx);
  if (props.length > 0)
    ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
  const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : isScalar(node) ? stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
  if (!props)
    return str;
  return isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/stringifyPair.js
function stringifyPair({ key: key2, value }, ctx, onComment, onChompKeep) {
  const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
  let keyComment = isNode(key2) && key2.comment || null;
  if (simpleKeys) {
    if (keyComment) {
      throw new Error("With simple keys, key nodes cannot have comments");
    }
    if (isCollection(key2) || !isNode(key2) && typeof key2 === "object") {
      const msg = "With simple keys, collection cannot be used as a key value";
      throw new Error(msg);
    }
  }
  let explicitKey = !simpleKeys && (!key2 || keyComment && value == null && !ctx.inFlow || isCollection(key2) || (isScalar(key2) ? key2.type === Scalar.BLOCK_FOLDED || key2.type === Scalar.BLOCK_LITERAL : typeof key2 === "object"));
  ctx = Object.assign({}, ctx, {
    allNullValues: false,
    implicitKey: !explicitKey && (simpleKeys || !allNullValues),
    indent: indent + indentStep
  });
  let keyCommentDone = false;
  let chompKeep = false;
  let str = stringify(key2, ctx, () => keyCommentDone = true, () => chompKeep = true);
  if (!explicitKey && !ctx.inFlow && str.length > 1024) {
    if (simpleKeys)
      throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
    explicitKey = true;
  }
  if (ctx.inFlow) {
    if (allNullValues || value == null) {
      if (keyCommentDone && onComment)
        onComment();
      return str === "" ? "?" : explicitKey ? `? ${str}` : str;
    }
  } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
    str = `? ${str}`;
    if (keyComment && !keyCommentDone) {
      str += lineComment(str, ctx.indent, commentString(keyComment));
    } else if (chompKeep && onChompKeep)
      onChompKeep();
    return str;
  }
  if (keyCommentDone)
    keyComment = null;
  if (explicitKey) {
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
    str = `? ${str}
${indent}:`;
  } else {
    str = `${str}:`;
    if (keyComment)
      str += lineComment(str, ctx.indent, commentString(keyComment));
  }
  let vsb, vcb, valueComment;
  if (isNode(value)) {
    vsb = !!value.spaceBefore;
    vcb = value.commentBefore;
    valueComment = value.comment;
  } else {
    vsb = false;
    vcb = null;
    valueComment = null;
    if (value && typeof value === "object")
      value = doc.createNode(value);
  }
  ctx.implicitKey = false;
  if (!explicitKey && !keyComment && isScalar(value))
    ctx.indentAtStart = str.length + 1;
  chompKeep = false;
  if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && isSeq(value) && !value.flow && !value.tag && !value.anchor) {
    ctx.indent = ctx.indent.substring(2);
  }
  let valueCommentDone = false;
  const valueStr = stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
  let ws = " ";
  if (keyComment || vsb || vcb) {
    ws = vsb ? "\n" : "";
    if (vcb) {
      const cs = commentString(vcb);
      ws += `
${indentComment(cs, ctx.indent)}`;
    }
    if (valueStr === "" && !ctx.inFlow) {
      if (ws === "\n" && valueComment)
        ws = "\n\n";
    } else {
      ws += `
${ctx.indent}`;
    }
  } else if (!explicitKey && isCollection(value)) {
    const vs0 = valueStr[0];
    const nl0 = valueStr.indexOf("\n");
    const hasNewline = nl0 !== -1;
    const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
    if (hasNewline || !flow) {
      let hasPropsLine = false;
      if (hasNewline && (vs0 === "&" || vs0 === "!")) {
        let sp0 = valueStr.indexOf(" ");
        if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
          sp0 = valueStr.indexOf(" ", sp0 + 1);
        }
        if (sp0 === -1 || nl0 < sp0)
          hasPropsLine = true;
      }
      if (!hasPropsLine)
        ws = `
${ctx.indent}`;
    }
  } else if (valueStr === "" || valueStr[0] === "\n") {
    ws = "";
  }
  str += ws + valueStr;
  if (ctx.inFlow) {
    if (valueCommentDone && onComment)
      onComment();
  } else if (valueComment && !valueCommentDone) {
    str += lineComment(str, ctx.indent, commentString(valueComment));
  } else if (chompKeep && onChompKeep) {
    onChompKeep();
  }
  return str;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/log.js
function warn(logLevel, warning) {
  if (logLevel === "debug" || logLevel === "warn") {
    console.warn(warning);
  }
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/merge.js
var MERGE_KEY = "<<";
var merge = {
  identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
  default: "key",
  tag: "tag:yaml.org,2002:merge",
  test: /^<<$/,
  resolve: () => Object.assign(new Scalar(Symbol(MERGE_KEY)), {
    addToJSMap: addMergeToJSMap
  }),
  stringify: () => MERGE_KEY
};
var isMergeKey = (ctx, key2) => (merge.identify(key2) || isScalar(key2) && (!key2.type || key2.type === Scalar.PLAIN) && merge.identify(key2.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
function addMergeToJSMap(ctx, map2, value) {
  const source = resolveAliasValue(ctx, value);
  if (isSeq(source))
    for (const it of source.items)
      mergeValue(ctx, map2, it);
  else if (Array.isArray(source))
    for (const it of source)
      mergeValue(ctx, map2, it);
  else
    mergeValue(ctx, map2, source);
}
function mergeValue(ctx, map2, value) {
  const source = resolveAliasValue(ctx, value);
  if (!isMap(source))
    throw new Error("Merge sources must be maps or map aliases");
  const srcMap = source.toJSON(null, ctx, Map);
  for (const [key2, value2] of srcMap) {
    if (map2 instanceof Map) {
      if (!map2.has(key2))
        map2.set(key2, value2);
    } else if (map2 instanceof Set) {
      map2.add(key2);
    } else if (!Object.prototype.hasOwnProperty.call(map2, key2)) {
      Object.defineProperty(map2, key2, {
        value: value2,
        writable: true,
        enumerable: true,
        configurable: true
      });
    }
  }
  return map2;
}
function resolveAliasValue(ctx, value) {
  return ctx && isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/addPairToJSMap.js
function addPairToJSMap(ctx, map2, { key: key2, value }) {
  if (isNode(key2) && key2.addToJSMap)
    key2.addToJSMap(ctx, map2, value);
  else if (isMergeKey(ctx, key2))
    addMergeToJSMap(ctx, map2, value);
  else {
    const jsKey = toJS(key2, "", ctx);
    if (map2 instanceof Map) {
      map2.set(jsKey, toJS(value, jsKey, ctx));
    } else if (map2 instanceof Set) {
      map2.add(jsKey);
    } else {
      const stringKey = stringifyKey(key2, jsKey, ctx);
      const jsValue = toJS(value, stringKey, ctx);
      if (stringKey in map2)
        Object.defineProperty(map2, stringKey, {
          value: jsValue,
          writable: true,
          enumerable: true,
          configurable: true
        });
      else
        map2[stringKey] = jsValue;
    }
  }
  return map2;
}
function stringifyKey(key2, jsKey, ctx) {
  if (jsKey === null)
    return "";
  if (typeof jsKey !== "object")
    return String(jsKey);
  if (isNode(key2) && ctx?.doc) {
    const strCtx = createStringifyContext(ctx.doc, {});
    strCtx.anchors = /* @__PURE__ */ new Set();
    for (const node of ctx.anchors.keys())
      strCtx.anchors.add(node.anchor);
    strCtx.inFlow = true;
    strCtx.inStringifyKey = true;
    const strKey = key2.toString(strCtx);
    if (!ctx.mapKeyWarned) {
      let jsonStr = JSON.stringify(strKey);
      if (jsonStr.length > 40)
        jsonStr = jsonStr.substring(0, 36) + '..."';
      warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
      ctx.mapKeyWarned = true;
    }
    return strKey;
  }
  return JSON.stringify(jsKey);
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/Pair.js
function createPair(key2, value, ctx) {
  const k = createNode(key2, void 0, ctx);
  const v = createNode(value, void 0, ctx);
  return new Pair(k, v);
}
var Pair = class _Pair {
  constructor(key2, value = null) {
    Object.defineProperty(this, NODE_TYPE, { value: PAIR });
    this.key = key2;
    this.value = value;
  }
  clone(schema4) {
    let { key: key2, value } = this;
    if (isNode(key2))
      key2 = key2.clone(schema4);
    if (isNode(value))
      value = value.clone(schema4);
    return new _Pair(key2, value);
  }
  toJSON(_, ctx) {
    const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
    return addPairToJSMap(ctx, pair, this);
  }
  toString(ctx, onComment, onChompKeep) {
    return ctx?.doc ? stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/stringifyCollection.js
function stringifyCollection(collection, ctx, options) {
  const flow = ctx.inFlow ?? collection.flow;
  const stringify4 = flow ? stringifyFlowCollection : stringifyBlockCollection;
  return stringify4(collection, ctx, options);
}
function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
  const { indent, options: { commentString } } = ctx;
  const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
  let chompKeep = false;
  const lines = [];
  for (let i = 0; i < items.length; ++i) {
    const item = items[i];
    let comment2 = null;
    if (isNode(item)) {
      if (!chompKeep && item.spaceBefore)
        lines.push("");
      addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
      if (item.comment)
        comment2 = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (!chompKeep && ik.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
      }
    }
    chompKeep = false;
    let str2 = stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
    if (comment2)
      str2 += lineComment(str2, itemIndent, commentString(comment2));
    if (chompKeep && comment2)
      chompKeep = false;
    lines.push(blockItemPrefix + str2);
  }
  let str;
  if (lines.length === 0) {
    str = flowChars.start + flowChars.end;
  } else {
    str = lines[0];
    for (let i = 1; i < lines.length; ++i) {
      const line = lines[i];
      str += line ? `
${indent}${line}` : "\n";
    }
  }
  if (comment) {
    str += "\n" + indentComment(commentString(comment), indent);
    if (onComment)
      onComment();
  } else if (chompKeep && onChompKeep)
    onChompKeep();
  return str;
}
function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
  const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
  itemIndent += indentStep;
  const itemCtx = Object.assign({}, ctx, {
    indent: itemIndent,
    inFlow: true,
    type: null
  });
  let reqNewline = false;
  let linesAtValue = 0;
  const lines = [];
  for (let i = 0; i < items.length; ++i) {
    const item = items[i];
    let comment = null;
    if (isNode(item)) {
      if (item.spaceBefore)
        lines.push("");
      addCommentBefore(ctx, lines, item.commentBefore, false);
      if (item.comment)
        comment = item.comment;
    } else if (isPair(item)) {
      const ik = isNode(item.key) ? item.key : null;
      if (ik) {
        if (ik.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, ik.commentBefore, false);
        if (ik.comment)
          reqNewline = true;
      }
      const iv = isNode(item.value) ? item.value : null;
      if (iv) {
        if (iv.comment)
          comment = iv.comment;
        if (iv.commentBefore)
          reqNewline = true;
      } else if (item.value == null && ik?.comment) {
        comment = ik.comment;
      }
    }
    if (comment)
      reqNewline = true;
    let str = stringify(item, itemCtx, () => comment = null);
    reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
    if (i < items.length - 1) {
      str += ",";
    } else if (ctx.options.trailingComma) {
      if (ctx.options.lineWidth > 0) {
        reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
      }
      if (reqNewline) {
        str += ",";
      }
    }
    if (comment)
      str += lineComment(str, itemIndent, commentString(comment));
    lines.push(str);
    linesAtValue = lines.length;
  }
  const { start, end } = flowChars;
  if (lines.length === 0) {
    return start + end;
  } else {
    if (!reqNewline) {
      const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
      reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
    }
    if (reqNewline) {
      let str = start;
      for (const line of lines)
        str += line ? `
${indentStep}${indent}${line}` : "\n";
      return `${str}
${indent}${end}`;
    } else {
      return `${start}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
    }
  }
}
function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
  if (comment && chompKeep)
    comment = comment.replace(/^\n+/, "");
  if (comment) {
    const ic = indentComment(commentString(comment), indent);
    lines.push(ic.trimStart());
  }
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/YAMLMap.js
function findPair(items, key2) {
  const k = isScalar(key2) ? key2.value : key2;
  for (const it of items) {
    if (isPair(it)) {
      if (it.key === key2 || it.key === k)
        return it;
      if (isScalar(it.key) && it.key.value === k)
        return it;
    }
  }
  return void 0;
}
var YAMLMap = class extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:map";
  }
  constructor(schema4) {
    super(MAP, schema4);
    this.items = [];
  }
  /**
   * A generic collection parsing method that can be extended
   * to other node classes that inherit from YAMLMap
   */
  static from(schema4, obj, ctx) {
    const { keepUndefined, replacer } = ctx;
    const map2 = new this(schema4);
    const add = (key2, value) => {
      if (typeof replacer === "function")
        value = replacer.call(obj, key2, value);
      else if (Array.isArray(replacer) && !replacer.includes(key2))
        return;
      if (value !== void 0 || keepUndefined)
        map2.items.push(createPair(key2, value, ctx));
    };
    if (obj instanceof Map) {
      for (const [key2, value] of obj)
        add(key2, value);
    } else if (obj && typeof obj === "object") {
      for (const key2 of Object.keys(obj))
        add(key2, obj[key2]);
    }
    if (typeof schema4.sortMapEntries === "function") {
      map2.items.sort(schema4.sortMapEntries);
    }
    return map2;
  }
  /**
   * Adds a value to the collection.
   *
   * @param overwrite - If not set `true`, using a key that is already in the
   *   collection will throw. Otherwise, overwrites the previous value.
   */
  add(pair, overwrite) {
    let _pair;
    if (isPair(pair))
      _pair = pair;
    else if (!pair || typeof pair !== "object" || !("key" in pair)) {
      _pair = new Pair(pair, pair?.value);
    } else
      _pair = new Pair(pair.key, pair.value);
    const prev = findPair(this.items, _pair.key);
    const sortEntries = this.schema?.sortMapEntries;
    if (prev) {
      if (!overwrite)
        throw new Error(`Key ${_pair.key} already set`);
      if (isScalar(prev.value) && isScalarValue(_pair.value))
        prev.value.value = _pair.value;
      else
        prev.value = _pair.value;
    } else if (sortEntries) {
      const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
      if (i === -1)
        this.items.push(_pair);
      else
        this.items.splice(i, 0, _pair);
    } else {
      this.items.push(_pair);
    }
  }
  delete(key2) {
    const it = findPair(this.items, key2);
    if (!it)
      return false;
    const del = this.items.splice(this.items.indexOf(it), 1);
    return del.length > 0;
  }
  get(key2, keepScalar) {
    const it = findPair(this.items, key2);
    const node = it?.value;
    return (!keepScalar && isScalar(node) ? node.value : node) ?? void 0;
  }
  has(key2) {
    return !!findPair(this.items, key2);
  }
  set(key2, value) {
    this.add(new Pair(key2, value), true);
  }
  /**
   * @param ctx - Conversion context, originally set in Document#toJS()
   * @param {Class} Type - If set, forces the returned collection type
   * @returns Instance of Type, Map, or Object
   */
  toJSON(_, ctx, Type) {
    const map2 = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
    if (ctx?.onCreate)
      ctx.onCreate(map2);
    for (const item of this.items)
      addPairToJSMap(ctx, map2, item);
    return map2;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    for (const item of this.items) {
      if (!isPair(item))
        throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
    }
    if (!ctx.allNullValues && this.hasAllNullValues(false))
      ctx = Object.assign({}, ctx, { allNullValues: true });
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "",
      flowChars: { start: "{", end: "}" },
      itemIndent: ctx.indent || "",
      onChompKeep,
      onComment
    });
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/common/map.js
var map = {
  collection: "map",
  default: true,
  nodeClass: YAMLMap,
  tag: "tag:yaml.org,2002:map",
  resolve(map2, onError) {
    if (!isMap(map2))
      onError("Expected a mapping for this tag");
    return map2;
  },
  createNode: (schema4, obj, ctx) => YAMLMap.from(schema4, obj, ctx)
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/nodes/YAMLSeq.js
var YAMLSeq = class extends Collection {
  static get tagName() {
    return "tag:yaml.org,2002:seq";
  }
  constructor(schema4) {
    super(SEQ, schema4);
    this.items = [];
  }
  add(value) {
    this.items.push(value);
  }
  /**
   * Removes a value from the collection.
   *
   * `key` must contain a representation of an integer for this to succeed.
   * It may be wrapped in a `Scalar`.
   *
   * @returns `true` if the item was found and removed.
   */
  delete(key2) {
    const idx = asItemIndex(key2);
    if (typeof idx !== "number")
      return false;
    const del = this.items.splice(idx, 1);
    return del.length > 0;
  }
  get(key2, keepScalar) {
    const idx = asItemIndex(key2);
    if (typeof idx !== "number")
      return void 0;
    const it = this.items[idx];
    return !keepScalar && isScalar(it) ? it.value : it;
  }
  /**
   * Checks if the collection includes a value with the key `key`.
   *
   * `key` must contain a representation of an integer for this to succeed.
   * It may be wrapped in a `Scalar`.
   */
  has(key2) {
    const idx = asItemIndex(key2);
    return typeof idx === "number" && idx < this.items.length;
  }
  /**
   * Sets a value in this collection. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   *
   * If `key` does not contain a representation of an integer, this will throw.
   * It may be wrapped in a `Scalar`.
   */
  set(key2, value) {
    const idx = asItemIndex(key2);
    if (typeof idx !== "number")
      throw new Error(`Expected a valid index, not ${key2}.`);
    const prev = this.items[idx];
    if (isScalar(prev) && isScalarValue(value))
      prev.value = value;
    else
      this.items[idx] = value;
  }
  toJSON(_, ctx) {
    const seq2 = [];
    if (ctx?.onCreate)
      ctx.onCreate(seq2);
    let i = 0;
    for (const item of this.items)
      seq2.push(toJS(item, String(i++), ctx));
    return seq2;
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    return stringifyCollection(this, ctx, {
      blockItemPrefix: "- ",
      flowChars: { start: "[", end: "]" },
      itemIndent: (ctx.indent || "") + "  ",
      onChompKeep,
      onComment
    });
  }
  static from(schema4, obj, ctx) {
    const { replacer } = ctx;
    const seq2 = new this(schema4);
    if (obj && Symbol.iterator in Object(obj)) {
      let i = 0;
      for (let it of obj) {
        if (typeof replacer === "function") {
          const key2 = obj instanceof Set ? it : String(i++);
          it = replacer.call(obj, key2, it);
        }
        seq2.items.push(createNode(it, void 0, ctx));
      }
    }
    return seq2;
  }
};
function asItemIndex(key2) {
  let idx = isScalar(key2) ? key2.value : key2;
  if (idx && typeof idx === "string")
    idx = Number(idx);
  return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/common/seq.js
var seq = {
  collection: "seq",
  default: true,
  nodeClass: YAMLSeq,
  tag: "tag:yaml.org,2002:seq",
  resolve(seq2, onError) {
    if (!isSeq(seq2))
      onError("Expected a sequence for this tag");
    return seq2;
  },
  createNode: (schema4, obj, ctx) => YAMLSeq.from(schema4, obj, ctx)
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/common/string.js
var string = {
  identify: (value) => typeof value === "string",
  default: true,
  tag: "tag:yaml.org,2002:str",
  resolve: (str) => str,
  stringify(item, ctx, onComment, onChompKeep) {
    ctx = Object.assign({ actualString: true }, ctx);
    return stringifyString(item, ctx, onComment, onChompKeep);
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/common/null.js
var nullTag = {
  identify: (value) => value == null,
  createNode: () => new Scalar(null),
  default: true,
  tag: "tag:yaml.org,2002:null",
  test: /^(?:~|[Nn]ull|NULL)?$/,
  resolve: () => new Scalar(null),
  stringify: ({ source }, ctx) => typeof source === "string" && nullTag.test.test(source) ? source : ctx.options.nullStr
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/core/bool.js
var boolTag = {
  identify: (value) => typeof value === "boolean",
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:[Tt]rue|TRUE|[Ff]alse|FALSE)$/,
  resolve: (str) => new Scalar(str[0] === "t" || str[0] === "T"),
  stringify({ source, value }, ctx) {
    if (source && boolTag.test.test(source)) {
      const sv = source[0] === "t" || source[0] === "T";
      if (value === sv)
        return source;
    }
    return value ? ctx.options.trueStr : ctx.options.falseStr;
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/stringifyNumber.js
function stringifyNumber({ format: format2, minFractionDigits, tag, value }) {
  if (typeof value === "bigint")
    return String(value);
  const num = typeof value === "number" ? value : Number(value);
  if (!isFinite(num))
    return isNaN(num) ? ".nan" : num < 0 ? "-.inf" : ".inf";
  let n = Object.is(value, -0) ? "-0" : JSON.stringify(value);
  if (!format2 && minFractionDigits && (!tag || tag === "tag:yaml.org,2002:float") && /^-?\d/.test(n) && !n.includes("e")) {
    let i = n.indexOf(".");
    if (i < 0) {
      i = n.length;
      n += ".";
    }
    let d = minFractionDigits - (n.length - i - 1);
    while (d-- > 0)
      n += "0";
  }
  return n;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/core/float.js
var floatNaN = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+(?:\.[0-9]*)?)[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:\.[0-9]+|[0-9]+\.[0-9]*)$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str));
    const dot = str.indexOf(".");
    if (dot !== -1 && str[str.length - 1] === "0")
      node.minFractionDigits = str.length - dot - 1;
    return node;
  },
  stringify: stringifyNumber
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/core/int.js
var intIdentify = (value) => typeof value === "bigint" || Number.isInteger(value);
var intResolve = (str, offset, radix, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str.substring(offset), radix);
function intStringify(node, radix, prefix) {
  const { value } = node;
  if (intIdentify(value) && value >= 0)
    return prefix + value.toString(radix);
  return stringifyNumber(node);
}
var intOct = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^0o[0-7]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 8, opt),
  stringify: (node) => intStringify(node, 8, "0o")
};
var int = {
  identify: intIdentify,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex = {
  identify: (value) => intIdentify(value) && value >= 0,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^0x[0-9a-fA-F]+$/,
  resolve: (str, _onError, opt) => intResolve(str, 2, 16, opt),
  stringify: (node) => intStringify(node, 16, "0x")
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/core/schema.js
var schema = [
  map,
  seq,
  string,
  nullTag,
  boolTag,
  intOct,
  int,
  intHex,
  floatNaN,
  floatExp,
  float
];

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/json/schema.js
function intIdentify2(value) {
  return typeof value === "bigint" || Number.isInteger(value);
}
var stringifyJSON = ({ value }) => JSON.stringify(value);
var jsonScalars = [
  {
    identify: (value) => typeof value === "string",
    default: true,
    tag: "tag:yaml.org,2002:str",
    resolve: (str) => str,
    stringify: stringifyJSON
  },
  {
    identify: (value) => value == null,
    createNode: () => new Scalar(null),
    default: true,
    tag: "tag:yaml.org,2002:null",
    test: /^null$/,
    resolve: () => null,
    stringify: stringifyJSON
  },
  {
    identify: (value) => typeof value === "boolean",
    default: true,
    tag: "tag:yaml.org,2002:bool",
    test: /^true$|^false$/,
    resolve: (str) => str === "true",
    stringify: stringifyJSON
  },
  {
    identify: intIdentify2,
    default: true,
    tag: "tag:yaml.org,2002:int",
    test: /^-?(?:0|[1-9][0-9]*)$/,
    resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
    stringify: ({ value }) => intIdentify2(value) ? value.toString() : JSON.stringify(value)
  },
  {
    identify: (value) => typeof value === "number",
    default: true,
    tag: "tag:yaml.org,2002:float",
    test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
    resolve: (str) => parseFloat(str),
    stringify: stringifyJSON
  }
];
var jsonError = {
  default: true,
  tag: "",
  test: /^/,
  resolve(str, onError) {
    onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
    return str;
  }
};
var schema2 = [map, seq].concat(jsonScalars, jsonError);

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/binary.js
var binary = {
  identify: (value) => value instanceof Uint8Array,
  // Buffer inherits from Uint8Array
  default: false,
  tag: "tag:yaml.org,2002:binary",
  /**
   * Returns a Buffer in node and an Uint8Array in browsers
   *
   * To use the resulting buffer as an image, you'll want to do something like:
   *
   *   const blob = new Blob([buffer], { type: 'image/jpeg' })
   *   document.querySelector('#photo').src = URL.createObjectURL(blob)
   */
  resolve(src, onError) {
    if (typeof atob === "function") {
      const str = atob(src.replace(/[\n\r]/g, ""));
      const buffer = new Uint8Array(str.length);
      for (let i = 0; i < str.length; ++i)
        buffer[i] = str.charCodeAt(i);
      return buffer;
    } else {
      onError("This environment does not support reading binary tags; either Buffer or atob is required");
      return src;
    }
  },
  stringify({ comment, type, value }, ctx, onComment, onChompKeep) {
    if (!value)
      return "";
    const buf = value;
    let str;
    if (typeof btoa === "function") {
      let s = "";
      for (let i = 0; i < buf.length; ++i)
        s += String.fromCharCode(buf[i]);
      str = btoa(s);
    } else {
      throw new Error("This environment does not support writing binary tags; either Buffer or btoa is required");
    }
    type ?? (type = Scalar.BLOCK_LITERAL);
    if (type !== Scalar.QUOTE_DOUBLE) {
      const lineWidth = Math.max(ctx.options.lineWidth - ctx.indent.length, ctx.options.minContentWidth);
      const n = Math.ceil(str.length / lineWidth);
      const lines = new Array(n);
      for (let i = 0, o = 0; i < n; ++i, o += lineWidth) {
        lines[i] = str.substr(o, lineWidth);
      }
      str = lines.join(type === Scalar.BLOCK_LITERAL ? "\n" : " ");
    }
    return stringifyString({ comment, type, value: str }, ctx, onComment, onChompKeep);
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/pairs.js
function resolvePairs(seq2, onError) {
  if (isSeq(seq2)) {
    for (let i = 0; i < seq2.items.length; ++i) {
      let item = seq2.items[i];
      if (isPair(item))
        continue;
      else if (isMap(item)) {
        if (item.items.length > 1)
          onError("Each pair must have its own sequence indicator");
        const pair = item.items[0] || new Pair(new Scalar(null));
        if (item.commentBefore)
          pair.key.commentBefore = pair.key.commentBefore ? `${item.commentBefore}
${pair.key.commentBefore}` : item.commentBefore;
        if (item.comment) {
          const cn = pair.value ?? pair.key;
          cn.comment = cn.comment ? `${item.comment}
${cn.comment}` : item.comment;
        }
        item = pair;
      }
      seq2.items[i] = isPair(item) ? item : new Pair(item);
    }
  } else
    onError("Expected a sequence for this tag");
  return seq2;
}
function createPairs(schema4, iterable, ctx) {
  const { replacer } = ctx;
  const pairs2 = new YAMLSeq(schema4);
  pairs2.tag = "tag:yaml.org,2002:pairs";
  let i = 0;
  if (iterable && Symbol.iterator in Object(iterable))
    for (let it of iterable) {
      if (typeof replacer === "function")
        it = replacer.call(iterable, String(i++), it);
      let key2, value;
      if (Array.isArray(it)) {
        if (it.length === 2) {
          key2 = it[0];
          value = it[1];
        } else
          throw new TypeError(`Expected [key, value] tuple: ${it}`);
      } else if (it && it instanceof Object) {
        const keys = Object.keys(it);
        if (keys.length === 1) {
          key2 = keys[0];
          value = it[key2];
        } else {
          throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
        }
      } else {
        key2 = it;
      }
      pairs2.items.push(createPair(key2, value, ctx));
    }
  return pairs2;
}
var pairs = {
  collection: "seq",
  default: false,
  tag: "tag:yaml.org,2002:pairs",
  resolve: resolvePairs,
  createNode: createPairs
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/omap.js
var YAMLOMap = class _YAMLOMap extends YAMLSeq {
  constructor() {
    super();
    this.add = YAMLMap.prototype.add.bind(this);
    this.delete = YAMLMap.prototype.delete.bind(this);
    this.get = YAMLMap.prototype.get.bind(this);
    this.has = YAMLMap.prototype.has.bind(this);
    this.set = YAMLMap.prototype.set.bind(this);
    this.tag = _YAMLOMap.tag;
  }
  /**
   * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
   * but TypeScript won't allow widening the signature of a child method.
   */
  toJSON(_, ctx) {
    if (!ctx)
      return super.toJSON(_);
    const map2 = /* @__PURE__ */ new Map();
    if (ctx?.onCreate)
      ctx.onCreate(map2);
    for (const pair of this.items) {
      let key2, value;
      if (isPair(pair)) {
        key2 = toJS(pair.key, "", ctx);
        value = toJS(pair.value, key2, ctx);
      } else {
        key2 = toJS(pair, "", ctx);
      }
      if (map2.has(key2))
        throw new Error("Ordered maps must not include duplicate keys");
      map2.set(key2, value);
    }
    return map2;
  }
  static from(schema4, iterable, ctx) {
    const pairs2 = createPairs(schema4, iterable, ctx);
    const omap2 = new this();
    omap2.items = pairs2.items;
    return omap2;
  }
};
YAMLOMap.tag = "tag:yaml.org,2002:omap";
var omap = {
  collection: "seq",
  identify: (value) => value instanceof Map,
  nodeClass: YAMLOMap,
  default: false,
  tag: "tag:yaml.org,2002:omap",
  resolve(seq2, onError) {
    const pairs2 = resolvePairs(seq2, onError);
    const seenKeys = [];
    for (const { key: key2 } of pairs2.items) {
      if (isScalar(key2)) {
        if (seenKeys.includes(key2.value)) {
          onError(`Ordered maps must not include duplicate keys: ${key2.value}`);
        } else {
          seenKeys.push(key2.value);
        }
      }
    }
    return Object.assign(new YAMLOMap(), pairs2);
  },
  createNode: (schema4, iterable, ctx) => YAMLOMap.from(schema4, iterable, ctx)
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/bool.js
function boolStringify({ value, source }, ctx) {
  const boolObj = value ? trueTag : falseTag;
  if (source && boolObj.test.test(source))
    return source;
  return value ? ctx.options.trueStr : ctx.options.falseStr;
}
var trueTag = {
  identify: (value) => value === true,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:Y|y|[Yy]es|YES|[Tt]rue|TRUE|[Oo]n|ON)$/,
  resolve: () => new Scalar(true),
  stringify: boolStringify
};
var falseTag = {
  identify: (value) => value === false,
  default: true,
  tag: "tag:yaml.org,2002:bool",
  test: /^(?:N|n|[Nn]o|NO|[Ff]alse|FALSE|[Oo]ff|OFF)$/,
  resolve: () => new Scalar(false),
  stringify: boolStringify
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/float.js
var floatNaN2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^(?:[-+]?\.(?:inf|Inf|INF)|\.nan|\.NaN|\.NAN)$/,
  resolve: (str) => str.slice(-3).toLowerCase() === "nan" ? NaN : str[0] === "-" ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY,
  stringify: stringifyNumber
};
var floatExp2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "EXP",
  test: /^[-+]?(?:[0-9][0-9_]*)?(?:\.[0-9_]*)?[eE][-+]?[0-9]+$/,
  resolve: (str) => parseFloat(str.replace(/_/g, "")),
  stringify(node) {
    const num = Number(node.value);
    return isFinite(num) ? num.toExponential() : stringifyNumber(node);
  }
};
var float2 = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  test: /^[-+]?(?:[0-9][0-9_]*)?\.[0-9_]*$/,
  resolve(str) {
    const node = new Scalar(parseFloat(str.replace(/_/g, "")));
    const dot = str.indexOf(".");
    if (dot !== -1) {
      const f = str.substring(dot + 1).replace(/_/g, "");
      if (f[f.length - 1] === "0")
        node.minFractionDigits = f.length;
    }
    return node;
  },
  stringify: stringifyNumber
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/int.js
var intIdentify3 = (value) => typeof value === "bigint" || Number.isInteger(value);
function intResolve2(str, offset, radix, { intAsBigInt }) {
  const sign = str[0];
  if (sign === "-" || sign === "+")
    offset += 1;
  str = str.substring(offset).replace(/_/g, "");
  if (intAsBigInt) {
    switch (radix) {
      case 2:
        str = `0b${str}`;
        break;
      case 8:
        str = `0o${str}`;
        break;
      case 16:
        str = `0x${str}`;
        break;
    }
    const n2 = BigInt(str);
    return sign === "-" ? BigInt(-1) * n2 : n2;
  }
  const n = parseInt(str, radix);
  return sign === "-" ? -1 * n : n;
}
function intStringify2(node, radix, prefix) {
  const { value } = node;
  if (intIdentify3(value)) {
    const str = value.toString(radix);
    return value < 0 ? "-" + prefix + str.substr(1) : prefix + str;
  }
  return stringifyNumber(node);
}
var intBin = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "BIN",
  test: /^[-+]?0b[0-1_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 2, opt),
  stringify: (node) => intStringify2(node, 2, "0b")
};
var intOct2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "OCT",
  test: /^[-+]?0[0-7_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 1, 8, opt),
  stringify: (node) => intStringify2(node, 8, "0")
};
var int2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  test: /^[-+]?[0-9][0-9_]*$/,
  resolve: (str, _onError, opt) => intResolve2(str, 0, 10, opt),
  stringify: stringifyNumber
};
var intHex2 = {
  identify: intIdentify3,
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "HEX",
  test: /^[-+]?0x[0-9a-fA-F_]+$/,
  resolve: (str, _onError, opt) => intResolve2(str, 2, 16, opt),
  stringify: (node) => intStringify2(node, 16, "0x")
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/set.js
var YAMLSet = class _YAMLSet extends YAMLMap {
  constructor(schema4) {
    super(schema4);
    this.tag = _YAMLSet.tag;
  }
  add(key2) {
    let pair;
    if (isPair(key2))
      pair = key2;
    else if (key2 && typeof key2 === "object" && "key" in key2 && "value" in key2 && key2.value === null)
      pair = new Pair(key2.key, null);
    else
      pair = new Pair(key2, null);
    const prev = findPair(this.items, pair.key);
    if (!prev)
      this.items.push(pair);
  }
  /**
   * If `keepPair` is `true`, returns the Pair matching `key`.
   * Otherwise, returns the value of that Pair's key.
   */
  get(key2, keepPair) {
    const pair = findPair(this.items, key2);
    return !keepPair && isPair(pair) ? isScalar(pair.key) ? pair.key.value : pair.key : pair;
  }
  set(key2, value) {
    if (typeof value !== "boolean")
      throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
    const prev = findPair(this.items, key2);
    if (prev && !value) {
      this.items.splice(this.items.indexOf(prev), 1);
    } else if (!prev && value) {
      this.items.push(new Pair(key2));
    }
  }
  toJSON(_, ctx) {
    return super.toJSON(_, ctx, Set);
  }
  toString(ctx, onComment, onChompKeep) {
    if (!ctx)
      return JSON.stringify(this);
    if (this.hasAllNullValues(true))
      return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
    else
      throw new Error("Set items must all have null values");
  }
  static from(schema4, iterable, ctx) {
    const { replacer } = ctx;
    const set2 = new this(schema4);
    if (iterable && Symbol.iterator in Object(iterable))
      for (let value of iterable) {
        if (typeof replacer === "function")
          value = replacer.call(iterable, value, value);
        set2.items.push(createPair(value, null, ctx));
      }
    return set2;
  }
};
YAMLSet.tag = "tag:yaml.org,2002:set";
var set = {
  collection: "map",
  identify: (value) => value instanceof Set,
  nodeClass: YAMLSet,
  default: false,
  tag: "tag:yaml.org,2002:set",
  createNode: (schema4, iterable, ctx) => YAMLSet.from(schema4, iterable, ctx),
  resolve(map2, onError) {
    if (isMap(map2)) {
      if (map2.hasAllNullValues(true))
        return Object.assign(new YAMLSet(), map2);
      else
        onError("Set items must all have null values");
    } else
      onError("Expected a mapping for this tag");
    return map2;
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/timestamp.js
function parseSexagesimal(str, asBigInt) {
  const sign = str[0];
  const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
  const num = (n) => asBigInt ? BigInt(n) : Number(n);
  const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
  return sign === "-" ? num(-1) * res : res;
}
function stringifySexagesimal(node) {
  let { value } = node;
  let num = (n) => n;
  if (typeof value === "bigint")
    num = (n) => BigInt(n);
  else if (isNaN(value) || !isFinite(value))
    return stringifyNumber(node);
  let sign = "";
  if (value < 0) {
    sign = "-";
    value *= num(-1);
  }
  const _60 = num(60);
  const parts = [value % _60];
  if (value < 60) {
    parts.unshift(0);
  } else {
    value = (value - parts[0]) / _60;
    parts.unshift(value % _60);
    if (value >= 60) {
      value = (value - parts[0]) / _60;
      parts.unshift(value);
    }
  }
  return sign + parts.map((n) => String(n).padStart(2, "0")).join(":").replace(/000000\d*$/, "");
}
var intTime = {
  identify: (value) => typeof value === "bigint" || Number.isInteger(value),
  default: true,
  tag: "tag:yaml.org,2002:int",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+$/,
  resolve: (str, _onError, { intAsBigInt }) => parseSexagesimal(str, intAsBigInt),
  stringify: stringifySexagesimal
};
var floatTime = {
  identify: (value) => typeof value === "number",
  default: true,
  tag: "tag:yaml.org,2002:float",
  format: "TIME",
  test: /^[-+]?[0-9][0-9_]*(?::[0-5]?[0-9])+\.[0-9_]*$/,
  resolve: (str) => parseSexagesimal(str, false),
  stringify: stringifySexagesimal
};
var timestamp = {
  identify: (value) => value instanceof Date,
  default: true,
  tag: "tag:yaml.org,2002:timestamp",
  // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
  // may be omitted altogether, resulting in a date format. In such a case, the time part is
  // assumed to be 00:00:00Z (start of day, UTC).
  test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
  resolve(str) {
    const match = str.match(timestamp.test);
    if (!match)
      throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
    const [, year, month, day, hour, minute, second] = match.map(Number);
    const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
    let date2 = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
    const tz = match[8];
    if (tz && tz !== "Z") {
      let d = parseSexagesimal(tz, false);
      if (Math.abs(d) < 30)
        d *= 60;
      date2 -= 6e4 * d;
    }
    return new Date(date2);
  },
  stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/yaml-1.1/schema.js
var schema3 = [
  map,
  seq,
  string,
  nullTag,
  trueTag,
  falseTag,
  intBin,
  intOct2,
  int2,
  intHex2,
  floatNaN2,
  floatExp2,
  float2,
  binary,
  merge,
  omap,
  pairs,
  set,
  intTime,
  floatTime,
  timestamp
];

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/tags.js
var schemas = /* @__PURE__ */ new Map([
  ["core", schema],
  ["failsafe", [map, seq, string]],
  ["json", schema2],
  ["yaml11", schema3],
  ["yaml-1.1", schema3]
]);
var tagsByName = {
  binary,
  bool: boolTag,
  float,
  floatExp,
  floatNaN,
  floatTime,
  int,
  intHex,
  intOct,
  intTime,
  map,
  merge,
  null: nullTag,
  omap,
  pairs,
  seq,
  set,
  timestamp
};
var coreKnownTags = {
  "tag:yaml.org,2002:binary": binary,
  "tag:yaml.org,2002:merge": merge,
  "tag:yaml.org,2002:omap": omap,
  "tag:yaml.org,2002:pairs": pairs,
  "tag:yaml.org,2002:set": set,
  "tag:yaml.org,2002:timestamp": timestamp
};
function getTags(customTags, schemaName, addMergeTag) {
  const schemaTags = schemas.get(schemaName);
  if (schemaTags && !customTags) {
    return addMergeTag && !schemaTags.includes(merge) ? schemaTags.concat(merge) : schemaTags.slice();
  }
  let tags = schemaTags;
  if (!tags) {
    if (Array.isArray(customTags))
      tags = [];
    else {
      const keys = Array.from(schemas.keys()).filter((key2) => key2 !== "yaml11").map((key2) => JSON.stringify(key2)).join(", ");
      throw new Error(`Unknown schema "${schemaName}"; use one of ${keys} or define customTags array`);
    }
  }
  if (Array.isArray(customTags)) {
    for (const tag of customTags)
      tags = tags.concat(tag);
  } else if (typeof customTags === "function") {
    tags = customTags(tags.slice());
  }
  if (addMergeTag)
    tags = tags.concat(merge);
  return tags.reduce((tags2, tag) => {
    const tagObj = typeof tag === "string" ? tagsByName[tag] : tag;
    if (!tagObj) {
      const tagName = JSON.stringify(tag);
      const keys = Object.keys(tagsByName).map((key2) => JSON.stringify(key2)).join(", ");
      throw new Error(`Unknown custom tag ${tagName}; use one of ${keys}`);
    }
    if (!tags2.includes(tagObj))
      tags2.push(tagObj);
    return tags2;
  }, []);
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/schema/Schema.js
var sortMapEntriesByKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
var Schema = class _Schema {
  constructor({ compat, customTags, merge: merge2, resolveKnownTags, schema: schema4, sortMapEntries, toStringDefaults }) {
    this.compat = Array.isArray(compat) ? getTags(compat, "compat") : compat ? getTags(null, compat) : null;
    this.name = typeof schema4 === "string" && schema4 || "core";
    this.knownTags = resolveKnownTags ? coreKnownTags : {};
    this.tags = getTags(customTags, this.name, merge2);
    this.toStringOptions = toStringDefaults ?? null;
    Object.defineProperty(this, MAP, { value: map });
    Object.defineProperty(this, SCALAR, { value: string });
    Object.defineProperty(this, SEQ, { value: seq });
    this.sortMapEntries = typeof sortMapEntries === "function" ? sortMapEntries : sortMapEntries === true ? sortMapEntriesByKey : null;
  }
  clone() {
    const copy = Object.create(_Schema.prototype, Object.getOwnPropertyDescriptors(this));
    copy.tags = this.tags.slice();
    return copy;
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/stringify/stringifyDocument.js
function stringifyDocument(doc, options) {
  const lines = [];
  let hasDirectives = options.directives === true;
  if (options.directives !== false && doc.directives) {
    const dir = doc.directives.toString(doc);
    if (dir) {
      lines.push(dir);
      hasDirectives = true;
    } else if (doc.directives.docStart)
      hasDirectives = true;
  }
  if (hasDirectives)
    lines.push("---");
  const ctx = createStringifyContext(doc, options);
  const { commentString } = ctx.options;
  if (doc.commentBefore) {
    if (lines.length !== 1)
      lines.unshift("");
    const cs = commentString(doc.commentBefore);
    lines.unshift(indentComment(cs, ""));
  }
  let chompKeep = false;
  let contentComment = null;
  if (doc.contents) {
    if (isNode(doc.contents)) {
      if (doc.contents.spaceBefore && hasDirectives)
        lines.push("");
      if (doc.contents.commentBefore) {
        const cs = commentString(doc.contents.commentBefore);
        lines.push(indentComment(cs, ""));
      }
      ctx.forceBlockIndent = !!doc.comment;
      contentComment = doc.contents.comment;
    }
    const onChompKeep = contentComment ? void 0 : () => chompKeep = true;
    let body = stringify(doc.contents, ctx, () => contentComment = null, onChompKeep);
    if (contentComment)
      body += lineComment(body, "", commentString(contentComment));
    if ((body[0] === "|" || body[0] === ">") && lines[lines.length - 1] === "---") {
      lines[lines.length - 1] = `--- ${body}`;
    } else
      lines.push(body);
  } else {
    lines.push(stringify(doc.contents, ctx));
  }
  if (doc.directives?.docEnd) {
    if (doc.comment) {
      const cs = commentString(doc.comment);
      if (cs.includes("\n")) {
        lines.push("...");
        lines.push(indentComment(cs, ""));
      } else {
        lines.push(`... ${cs}`);
      }
    } else {
      lines.push("...");
    }
  } else {
    let dc = doc.comment;
    if (dc && chompKeep)
      dc = dc.replace(/^\n+/, "");
    if (dc) {
      if ((!chompKeep || contentComment) && lines[lines.length - 1] !== "")
        lines.push("");
      lines.push(indentComment(commentString(dc), ""));
    }
  }
  return lines.join("\n") + "\n";
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/doc/Document.js
var Document = class _Document {
  constructor(value, replacer, options) {
    this.commentBefore = null;
    this.comment = null;
    this.errors = [];
    this.warnings = [];
    Object.defineProperty(this, NODE_TYPE, { value: DOC });
    let _replacer = null;
    if (typeof replacer === "function" || Array.isArray(replacer)) {
      _replacer = replacer;
    } else if (options === void 0 && replacer) {
      options = replacer;
      replacer = void 0;
    }
    const opt = Object.assign({
      intAsBigInt: false,
      keepSourceTokens: false,
      logLevel: "warn",
      prettyErrors: true,
      strict: true,
      stringKeys: false,
      uniqueKeys: true,
      version: "1.2"
    }, options);
    this.options = opt;
    let { version } = opt;
    if (options?._directives) {
      this.directives = options._directives.atDocument();
      if (this.directives.yaml.explicit)
        version = this.directives.yaml.version;
    } else
      this.directives = new Directives({ version });
    this.setSchema(version, options);
    this.contents = value === void 0 ? null : this.createNode(value, _replacer, options);
  }
  /**
   * Create a deep copy of this Document and its contents.
   *
   * Custom Node values that inherit from `Object` still refer to their original instances.
   */
  clone() {
    const copy = Object.create(_Document.prototype, {
      [NODE_TYPE]: { value: DOC }
    });
    copy.commentBefore = this.commentBefore;
    copy.comment = this.comment;
    copy.errors = this.errors.slice();
    copy.warnings = this.warnings.slice();
    copy.options = Object.assign({}, this.options);
    if (this.directives)
      copy.directives = this.directives.clone();
    copy.schema = this.schema.clone();
    copy.contents = isNode(this.contents) ? this.contents.clone(copy.schema) : this.contents;
    if (this.range)
      copy.range = this.range.slice();
    return copy;
  }
  /** Adds a value to the document. */
  add(value) {
    if (assertCollection(this.contents))
      this.contents.add(value);
  }
  /** Adds a value to the document. */
  addIn(path, value) {
    if (assertCollection(this.contents))
      this.contents.addIn(path, value);
  }
  /**
   * Create a new `Alias` node, ensuring that the target `node` has the required anchor.
   *
   * If `node` already has an anchor, `name` is ignored.
   * Otherwise, the `node.anchor` value will be set to `name`,
   * or if an anchor with that name is already present in the document,
   * `name` will be used as a prefix for a new unique anchor.
   * If `name` is undefined, the generated anchor will use 'a' as a prefix.
   */
  createAlias(node, name) {
    if (!node.anchor) {
      const prev = anchorNames(this);
      node.anchor = // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
      !name || prev.has(name) ? findNewAnchor(name || "a", prev) : name;
    }
    return new Alias(node.anchor);
  }
  createNode(value, replacer, options) {
    let _replacer = void 0;
    if (typeof replacer === "function") {
      value = replacer.call({ "": value }, "", value);
      _replacer = replacer;
    } else if (Array.isArray(replacer)) {
      const keyToStr = (v) => typeof v === "number" || v instanceof String || v instanceof Number;
      const asStr = replacer.filter(keyToStr).map(String);
      if (asStr.length > 0)
        replacer = replacer.concat(asStr);
      _replacer = replacer;
    } else if (options === void 0 && replacer) {
      options = replacer;
      replacer = void 0;
    }
    const { aliasDuplicateObjects, anchorPrefix, flow, keepUndefined, onTagObj, tag } = options ?? {};
    const { onAnchor, setAnchors, sourceObjects } = createNodeAnchors(
      this,
      // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
      anchorPrefix || "a"
    );
    const ctx = {
      aliasDuplicateObjects: aliasDuplicateObjects ?? true,
      keepUndefined: keepUndefined ?? false,
      onAnchor,
      onTagObj,
      replacer: _replacer,
      schema: this.schema,
      sourceObjects
    };
    const node = createNode(value, tag, ctx);
    if (flow && isCollection(node))
      node.flow = true;
    setAnchors();
    return node;
  }
  /**
   * Convert a key and a value into a `Pair` using the current schema,
   * recursively wrapping all values as `Scalar` or `Collection` nodes.
   */
  createPair(key2, value, options = {}) {
    const k = this.createNode(key2, null, options);
    const v = this.createNode(value, null, options);
    return new Pair(k, v);
  }
  /**
   * Removes a value from the document.
   * @returns `true` if the item was found and removed.
   */
  delete(key2) {
    return assertCollection(this.contents) ? this.contents.delete(key2) : false;
  }
  /**
   * Removes a value from the document.
   * @returns `true` if the item was found and removed.
   */
  deleteIn(path) {
    if (isEmptyPath(path)) {
      if (this.contents == null)
        return false;
      this.contents = null;
      return true;
    }
    return assertCollection(this.contents) ? this.contents.deleteIn(path) : false;
  }
  /**
   * Returns item at `key`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  get(key2, keepScalar) {
    return isCollection(this.contents) ? this.contents.get(key2, keepScalar) : void 0;
  }
  /**
   * Returns item at `path`, or `undefined` if not found. By default unwraps
   * scalar values from their surrounding node; to disable set `keepScalar` to
   * `true` (collections are always returned intact).
   */
  getIn(path, keepScalar) {
    if (isEmptyPath(path))
      return !keepScalar && isScalar(this.contents) ? this.contents.value : this.contents;
    return isCollection(this.contents) ? this.contents.getIn(path, keepScalar) : void 0;
  }
  /**
   * Checks if the document includes a value with the key `key`.
   */
  has(key2) {
    return isCollection(this.contents) ? this.contents.has(key2) : false;
  }
  /**
   * Checks if the document includes a value at `path`.
   */
  hasIn(path) {
    if (isEmptyPath(path))
      return this.contents !== void 0;
    return isCollection(this.contents) ? this.contents.hasIn(path) : false;
  }
  /**
   * Sets a value in this document. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  set(key2, value) {
    if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, [key2], value);
    } else if (assertCollection(this.contents)) {
      this.contents.set(key2, value);
    }
  }
  /**
   * Sets a value in this document. For `!!set`, `value` needs to be a
   * boolean to add/remove the item from the set.
   */
  setIn(path, value) {
    if (isEmptyPath(path)) {
      this.contents = value;
    } else if (this.contents == null) {
      this.contents = collectionFromPath(this.schema, Array.from(path), value);
    } else if (assertCollection(this.contents)) {
      this.contents.setIn(path, value);
    }
  }
  /**
   * Change the YAML version and schema used by the document.
   * A `null` version disables support for directives, explicit tags, anchors, and aliases.
   * It also requires the `schema` option to be given as a `Schema` instance value.
   *
   * Overrides all previously set schema options.
   */
  setSchema(version, options = {}) {
    if (typeof version === "number")
      version = String(version);
    let opt;
    switch (version) {
      case "1.1":
        if (this.directives)
          this.directives.yaml.version = "1.1";
        else
          this.directives = new Directives({ version: "1.1" });
        opt = { resolveKnownTags: false, schema: "yaml-1.1" };
        break;
      case "1.2":
      case "next":
        if (this.directives)
          this.directives.yaml.version = version;
        else
          this.directives = new Directives({ version });
        opt = { resolveKnownTags: true, schema: "core" };
        break;
      case null:
        if (this.directives)
          delete this.directives;
        opt = null;
        break;
      default: {
        const sv = JSON.stringify(version);
        throw new Error(`Expected '1.1', '1.2' or null as first argument, but found: ${sv}`);
      }
    }
    if (options.schema instanceof Object)
      this.schema = options.schema;
    else if (opt)
      this.schema = new Schema(Object.assign(opt, options));
    else
      throw new Error(`With a null YAML version, the { schema: Schema } option is required`);
  }
  // json & jsonArg are only used from toJSON()
  toJS({ json, jsonArg, mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
    const ctx = {
      anchors: /* @__PURE__ */ new Map(),
      doc: this,
      keep: !json,
      mapAsMap: mapAsMap === true,
      mapKeyWarned: false,
      maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
    };
    const res = toJS(this.contents, jsonArg ?? "", ctx);
    if (typeof onAnchor === "function")
      for (const { count: count2, res: res2 } of ctx.anchors.values())
        onAnchor(res2, count2);
    return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
  }
  /**
   * A JSON representation of the document `contents`.
   *
   * @param jsonArg Used by `JSON.stringify` to indicate the array index or
   *   property name.
   */
  toJSON(jsonArg, onAnchor) {
    return this.toJS({ json: true, jsonArg, mapAsMap: false, onAnchor });
  }
  /** A YAML representation of the document. */
  toString(options = {}) {
    if (this.errors.length > 0)
      throw new Error("Document with errors cannot be stringified");
    if ("indent" in options && (!Number.isInteger(options.indent) || Number(options.indent) <= 0)) {
      const s = JSON.stringify(options.indent);
      throw new Error(`"indent" option must be a positive integer, not ${s}`);
    }
    return stringifyDocument(this, options);
  }
};
function assertCollection(contents) {
  if (isCollection(contents))
    return true;
  throw new Error("Expected a YAML collection as document contents");
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/errors.js
var YAMLError = class extends Error {
  constructor(name, pos, code, message) {
    super();
    this.name = name;
    this.code = code;
    this.message = message;
    this.pos = pos;
  }
};
var YAMLParseError = class extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLParseError", pos, code, message);
  }
};
var YAMLWarning = class extends YAMLError {
  constructor(pos, code, message) {
    super("YAMLWarning", pos, code, message);
  }
};
var prettifyError = (src, lc) => (error) => {
  if (error.pos[0] === -1)
    return;
  error.linePos = error.pos.map((pos) => lc.linePos(pos));
  const { line, col } = error.linePos[0];
  error.message += ` at line ${line}, column ${col}`;
  let ci = col - 1;
  let lineStr = src.substring(lc.lineStarts[line - 1], lc.lineStarts[line]).replace(/[\n\r]+$/, "");
  if (ci >= 60 && lineStr.length > 80) {
    const trimStart = Math.min(ci - 39, lineStr.length - 79);
    lineStr = "\u2026" + lineStr.substring(trimStart);
    ci -= trimStart - 1;
  }
  if (lineStr.length > 80)
    lineStr = lineStr.substring(0, 79) + "\u2026";
  if (line > 1 && /^ *$/.test(lineStr.substring(0, ci))) {
    let prev = src.substring(lc.lineStarts[line - 2], lc.lineStarts[line - 1]);
    if (prev.length > 80)
      prev = prev.substring(0, 79) + "\u2026\n";
    lineStr = prev + lineStr;
  }
  if (/[^ ]/.test(lineStr)) {
    let count2 = 1;
    const end = error.linePos[1];
    if (end?.line === line && end.col > col) {
      count2 = Math.max(1, Math.min(end.col - col, 80 - ci));
    }
    const pointer = " ".repeat(ci) + "^".repeat(count2);
    error.message += `:

${lineStr}
${pointer}
`;
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/resolve-props.js
function resolveProps(tokens, { flow, indicator, next, offset, onError, parentIndent, startOnNewline }) {
  let spaceBefore = false;
  let atNewline = startOnNewline;
  let hasSpace = startOnNewline;
  let comment = "";
  let commentSep = "";
  let hasNewline = false;
  let reqSpace = false;
  let tab = null;
  let anchor = null;
  let tag = null;
  let newlineAfterProp = null;
  let comma = null;
  let found = null;
  let start = null;
  for (const token of tokens) {
    if (reqSpace) {
      if (token.type !== "space" && token.type !== "newline" && token.type !== "comma")
        onError(token.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
      reqSpace = false;
    }
    if (tab) {
      if (atNewline && token.type !== "comment" && token.type !== "newline") {
        onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
      }
      tab = null;
    }
    switch (token.type) {
      case "space":
        if (!flow && (indicator !== "doc-start" || next?.type !== "flow-collection") && token.source.includes("	")) {
          tab = token;
        }
        hasSpace = true;
        break;
      case "comment": {
        if (!hasSpace)
          onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
        const cb = token.source.substring(1) || " ";
        if (!comment)
          comment = cb;
        else
          comment += commentSep + cb;
        commentSep = "";
        atNewline = false;
        break;
      }
      case "newline":
        if (atNewline) {
          if (comment)
            comment += token.source;
          else if (!found || indicator !== "seq-item-ind")
            spaceBefore = true;
        } else
          commentSep += token.source;
        atNewline = true;
        hasNewline = true;
        if (anchor || tag)
          newlineAfterProp = token;
        hasSpace = true;
        break;
      case "anchor":
        if (anchor)
          onError(token, "MULTIPLE_ANCHORS", "A node can have at most one anchor");
        if (token.source.endsWith(":"))
          onError(token.offset + token.source.length - 1, "BAD_ALIAS", "Anchor ending in : is ambiguous", true);
        anchor = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      case "tag": {
        if (tag)
          onError(token, "MULTIPLE_TAGS", "A node can have at most one tag");
        tag = token;
        start ?? (start = token.offset);
        atNewline = false;
        hasSpace = false;
        reqSpace = true;
        break;
      }
      case indicator:
        if (anchor || tag)
          onError(token, "BAD_PROP_ORDER", `Anchors and tags must be after the ${token.source} indicator`);
        if (found)
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.source} in ${flow ?? "collection"}`);
        found = token;
        atNewline = indicator === "seq-item-ind" || indicator === "explicit-key-ind";
        hasSpace = false;
        break;
      case "comma":
        if (flow) {
          if (comma)
            onError(token, "UNEXPECTED_TOKEN", `Unexpected , in ${flow}`);
          comma = token;
          atNewline = false;
          hasSpace = false;
          break;
        }
      // else fallthrough
      default:
        onError(token, "UNEXPECTED_TOKEN", `Unexpected ${token.type} token`);
        atNewline = false;
        hasSpace = false;
    }
  }
  const last = tokens[tokens.length - 1];
  const end = last ? last.offset + last.source.length : offset;
  if (reqSpace && next && next.type !== "space" && next.type !== "newline" && next.type !== "comma" && (next.type !== "scalar" || next.source !== "")) {
    onError(next.offset, "MISSING_CHAR", "Tags and anchors must be separated from the next token by white space");
  }
  if (tab && (atNewline && tab.indent <= parentIndent || next?.type === "block-map" || next?.type === "block-seq"))
    onError(tab, "TAB_AS_INDENT", "Tabs are not allowed as indentation");
  return {
    comma,
    found,
    spaceBefore,
    comment,
    hasNewline,
    anchor,
    tag,
    newlineAfterProp,
    end,
    start: start ?? end
  };
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/util-contains-newline.js
function containsNewline(key2) {
  if (!key2)
    return null;
  switch (key2.type) {
    case "alias":
    case "scalar":
    case "double-quoted-scalar":
    case "single-quoted-scalar":
      if (key2.source.includes("\n"))
        return true;
      if (key2.end) {
        for (const st of key2.end)
          if (st.type === "newline")
            return true;
      }
      return false;
    case "flow-collection":
      for (const it of key2.items) {
        for (const st of it.start)
          if (st.type === "newline")
            return true;
        if (it.sep) {
          for (const st of it.sep)
            if (st.type === "newline")
              return true;
        }
        if (containsNewline(it.key) || containsNewline(it.value))
          return true;
      }
      return false;
    default:
      return true;
  }
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/util-flow-indent-check.js
function flowIndentCheck(indent, fc, onError) {
  if (fc?.type === "flow-collection") {
    const end = fc.end[0];
    if (end.indent === indent && (end.source === "]" || end.source === "}") && containsNewline(fc)) {
      const msg = "Flow end indicator should be more indented than parent";
      onError(end, "BAD_INDENT", msg, true);
    }
  }
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/util-map-includes.js
function mapIncludes(ctx, items, search) {
  const { uniqueKeys } = ctx.options;
  if (uniqueKeys === false)
    return false;
  const isEqual = typeof uniqueKeys === "function" ? uniqueKeys : (a, b) => a === b || isScalar(a) && isScalar(b) && a.value === b.value;
  return items.some((pair) => isEqual(pair.key, search));
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/resolve-block-map.js
var startColMsg = "All mapping items must start at the same column";
function resolveBlockMap({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, bm, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLMap;
  const map2 = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  let offset = bm.offset;
  let commentEnd = null;
  for (const collItem of bm.items) {
    const { start, key: key2, sep, value } = collItem;
    const keyProps = resolveProps(start, {
      indicator: "explicit-key-ind",
      next: key2 ?? sep?.[0],
      offset,
      onError,
      parentIndent: bm.indent,
      startOnNewline: true
    });
    const implicitKey = !keyProps.found;
    if (implicitKey) {
      if (key2) {
        if (key2.type === "block-seq")
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "A block sequence may not be used as an implicit map key");
        else if ("indent" in key2 && key2.indent !== bm.indent)
          onError(offset, "BAD_INDENT", startColMsg);
      }
      if (!keyProps.anchor && !keyProps.tag && !sep) {
        commentEnd = keyProps.end;
        if (keyProps.comment) {
          if (map2.comment)
            map2.comment += "\n" + keyProps.comment;
          else
            map2.comment = keyProps.comment;
        }
        continue;
      }
      if (keyProps.newlineAfterProp || containsNewline(key2)) {
        onError(key2 ?? start[start.length - 1], "MULTILINE_IMPLICIT_KEY", "Implicit keys need to be on a single line");
      }
    } else if (keyProps.found?.indent !== bm.indent) {
      onError(offset, "BAD_INDENT", startColMsg);
    }
    ctx.atKey = true;
    const keyStart = keyProps.end;
    const keyNode = key2 ? composeNode2(ctx, key2, keyProps, onError) : composeEmptyNode2(ctx, keyStart, start, null, keyProps, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bm.indent, key2, onError);
    ctx.atKey = false;
    if (mapIncludes(ctx, map2.items, keyNode))
      onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
    const valueProps = resolveProps(sep ?? [], {
      indicator: "map-value-ind",
      next: value,
      offset: keyNode.range[2],
      onError,
      parentIndent: bm.indent,
      startOnNewline: !key2 || key2.type === "block-scalar"
    });
    offset = valueProps.end;
    if (valueProps.found) {
      if (implicitKey) {
        if (value?.type === "block-map" && !valueProps.hasNewline)
          onError(offset, "BLOCK_AS_IMPLICIT_KEY", "Nested mappings are not allowed in compact mappings");
        if (ctx.options.strict && keyProps.start < valueProps.found.offset - 1024)
          onError(keyNode.range, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit block mapping key");
      }
      const valueNode = value ? composeNode2(ctx, value, valueProps, onError) : composeEmptyNode2(ctx, offset, sep, null, valueProps, onError);
      if (ctx.schema.compat)
        flowIndentCheck(bm.indent, value, onError);
      offset = valueNode.range[2];
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map2.items.push(pair);
    } else {
      if (implicitKey)
        onError(keyNode.range, "MISSING_CHAR", "Implicit map keys need to be followed by map values");
      if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += "\n" + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      map2.items.push(pair);
    }
  }
  if (commentEnd && commentEnd < offset)
    onError(commentEnd, "IMPOSSIBLE", "Map comment with trailing content");
  map2.range = [bm.offset, offset, commentEnd ?? offset];
  return map2;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/resolve-block-seq.js
function resolveBlockSeq({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, bs, onError, tag) {
  const NodeClass = tag?.nodeClass ?? YAMLSeq;
  const seq2 = new NodeClass(ctx.schema);
  if (ctx.atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = bs.offset;
  let commentEnd = null;
  for (const { start, value } of bs.items) {
    const props = resolveProps(start, {
      indicator: "seq-item-ind",
      next: value,
      offset,
      onError,
      parentIndent: bs.indent,
      startOnNewline: true
    });
    if (!props.found) {
      if (props.anchor || props.tag || value) {
        if (value?.type === "block-seq")
          onError(props.end, "BAD_INDENT", "All sequence items must start at the same column");
        else
          onError(offset, "MISSING_CHAR", "Sequence item without - indicator");
      } else {
        commentEnd = props.end;
        if (props.comment)
          seq2.comment = props.comment;
        continue;
      }
    }
    const node = value ? composeNode2(ctx, value, props, onError) : composeEmptyNode2(ctx, props.end, start, null, props, onError);
    if (ctx.schema.compat)
      flowIndentCheck(bs.indent, value, onError);
    offset = node.range[2];
    seq2.items.push(node);
  }
  seq2.range = [bs.offset, offset, commentEnd ?? offset];
  return seq2;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/resolve-end.js
function resolveEnd(end, offset, reqSpace, onError) {
  let comment = "";
  if (end) {
    let hasSpace = false;
    let sep = "";
    for (const token of end) {
      const { source, type } = token;
      switch (type) {
        case "space":
          hasSpace = true;
          break;
        case "comment": {
          if (reqSpace && !hasSpace)
            onError(token, "MISSING_CHAR", "Comments must be separated from other tokens by white space characters");
          const cb = source.substring(1) || " ";
          if (!comment)
            comment = cb;
          else
            comment += sep + cb;
          sep = "";
          break;
        }
        case "newline":
          if (comment)
            sep += source;
          hasSpace = true;
          break;
        default:
          onError(token, "UNEXPECTED_TOKEN", `Unexpected ${type} at node end`);
      }
      offset += source.length;
    }
  }
  return { comment, offset };
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/resolve-flow-collection.js
var blockMsg = "Block collections are not allowed within flow collections";
var isBlock = (token) => token && (token.type === "block-map" || token.type === "block-seq");
function resolveFlowCollection({ composeNode: composeNode2, composeEmptyNode: composeEmptyNode2 }, ctx, fc, onError, tag) {
  const isMap2 = fc.start.source === "{";
  const fcName = isMap2 ? "flow map" : "flow sequence";
  const NodeClass = tag?.nodeClass ?? (isMap2 ? YAMLMap : YAMLSeq);
  const coll = new NodeClass(ctx.schema);
  coll.flow = true;
  const atRoot = ctx.atRoot;
  if (atRoot)
    ctx.atRoot = false;
  if (ctx.atKey)
    ctx.atKey = false;
  let offset = fc.offset + fc.start.source.length;
  for (let i = 0; i < fc.items.length; ++i) {
    const collItem = fc.items[i];
    const { start, key: key2, sep, value } = collItem;
    const props = resolveProps(start, {
      flow: fcName,
      indicator: "explicit-key-ind",
      next: key2 ?? sep?.[0],
      offset,
      onError,
      parentIndent: fc.indent,
      startOnNewline: false
    });
    if (!props.found) {
      if (!props.anchor && !props.tag && !sep && !value) {
        if (i === 0 && props.comma)
          onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
        else if (i < fc.items.length - 1)
          onError(props.start, "UNEXPECTED_TOKEN", `Unexpected empty item in ${fcName}`);
        if (props.comment) {
          if (coll.comment)
            coll.comment += "\n" + props.comment;
          else
            coll.comment = props.comment;
        }
        offset = props.end;
        continue;
      }
      if (!isMap2 && ctx.options.strict && containsNewline(key2))
        onError(
          key2,
          // checked by containsNewline()
          "MULTILINE_IMPLICIT_KEY",
          "Implicit keys of flow sequence pairs need to be on a single line"
        );
    }
    if (i === 0) {
      if (props.comma)
        onError(props.comma, "UNEXPECTED_TOKEN", `Unexpected , in ${fcName}`);
    } else {
      if (!props.comma)
        onError(props.start, "MISSING_CHAR", `Missing , between ${fcName} items`);
      if (props.comment) {
        let prevItemComment = "";
        loop: for (const st of start) {
          switch (st.type) {
            case "comma":
            case "space":
              break;
            case "comment":
              prevItemComment = st.source.substring(1);
              break loop;
            default:
              break loop;
          }
        }
        if (prevItemComment) {
          let prev = coll.items[coll.items.length - 1];
          if (isPair(prev))
            prev = prev.value ?? prev.key;
          if (prev.comment)
            prev.comment += "\n" + prevItemComment;
          else
            prev.comment = prevItemComment;
          props.comment = props.comment.substring(prevItemComment.length + 1);
        }
      }
    }
    if (!isMap2 && !sep && !props.found) {
      const valueNode = value ? composeNode2(ctx, value, props, onError) : composeEmptyNode2(ctx, props.end, sep, null, props, onError);
      coll.items.push(valueNode);
      offset = valueNode.range[2];
      if (isBlock(value))
        onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
    } else {
      ctx.atKey = true;
      const keyStart = props.end;
      const keyNode = key2 ? composeNode2(ctx, key2, props, onError) : composeEmptyNode2(ctx, keyStart, start, null, props, onError);
      if (isBlock(key2))
        onError(keyNode.range, "BLOCK_IN_FLOW", blockMsg);
      ctx.atKey = false;
      const valueProps = resolveProps(sep ?? [], {
        flow: fcName,
        indicator: "map-value-ind",
        next: value,
        offset: keyNode.range[2],
        onError,
        parentIndent: fc.indent,
        startOnNewline: false
      });
      if (valueProps.found) {
        if (!isMap2 && !props.found && ctx.options.strict) {
          if (sep)
            for (const st of sep) {
              if (st === valueProps.found)
                break;
              if (st.type === "newline") {
                onError(st, "MULTILINE_IMPLICIT_KEY", "Implicit keys of flow sequence pairs need to be on a single line");
                break;
              }
            }
          if (props.start < valueProps.found.offset - 1024)
            onError(valueProps.found, "KEY_OVER_1024_CHARS", "The : indicator must be at most 1024 chars after the start of an implicit flow sequence key");
        }
      } else if (value) {
        if ("source" in value && value.source?.[0] === ":")
          onError(value, "MISSING_CHAR", `Missing space after : in ${fcName}`);
        else
          onError(valueProps.start, "MISSING_CHAR", `Missing , or : between ${fcName} items`);
      }
      const valueNode = value ? composeNode2(ctx, value, valueProps, onError) : valueProps.found ? composeEmptyNode2(ctx, valueProps.end, sep, null, valueProps, onError) : null;
      if (valueNode) {
        if (isBlock(value))
          onError(valueNode.range, "BLOCK_IN_FLOW", blockMsg);
      } else if (valueProps.comment) {
        if (keyNode.comment)
          keyNode.comment += "\n" + valueProps.comment;
        else
          keyNode.comment = valueProps.comment;
      }
      const pair = new Pair(keyNode, valueNode);
      if (ctx.options.keepSourceTokens)
        pair.srcToken = collItem;
      if (isMap2) {
        const map2 = coll;
        if (mapIncludes(ctx, map2.items, keyNode))
          onError(keyStart, "DUPLICATE_KEY", "Map keys must be unique");
        map2.items.push(pair);
      } else {
        const map2 = new YAMLMap(ctx.schema);
        map2.flow = true;
        map2.items.push(pair);
        const endRange = (valueNode ?? keyNode).range;
        map2.range = [keyNode.range[0], endRange[1], endRange[2]];
        coll.items.push(map2);
      }
      offset = valueNode ? valueNode.range[2] : valueProps.end;
    }
  }
  const expectedEnd = isMap2 ? "}" : "]";
  const [ce, ...ee] = fc.end;
  let cePos = offset;
  if (ce?.source === expectedEnd)
    cePos = ce.offset + ce.source.length;
  else {
    const name = fcName[0].toUpperCase() + fcName.substring(1);
    const msg = atRoot ? `${name} must end with a ${expectedEnd}` : `${name} in block collection must be sufficiently indented and end with a ${expectedEnd}`;
    onError(offset, atRoot ? "MISSING_CHAR" : "BAD_INDENT", msg);
    if (ce && ce.source.length !== 1)
      ee.unshift(ce);
  }
  if (ee.length > 0) {
    const end = resolveEnd(ee, cePos, ctx.options.strict, onError);
    if (end.comment) {
      if (coll.comment)
        coll.comment += "\n" + end.comment;
      else
        coll.comment = end.comment;
    }
    coll.range = [fc.offset, cePos, end.offset];
  } else {
    coll.range = [fc.offset, cePos, cePos];
  }
  return coll;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/compose-collection.js
function resolveCollection(CN2, ctx, token, onError, tagName, tag) {
  const coll = token.type === "block-map" ? resolveBlockMap(CN2, ctx, token, onError, tag) : token.type === "block-seq" ? resolveBlockSeq(CN2, ctx, token, onError, tag) : resolveFlowCollection(CN2, ctx, token, onError, tag);
  const Coll = coll.constructor;
  if (tagName === "!" || tagName === Coll.tagName) {
    coll.tag = Coll.tagName;
    return coll;
  }
  if (tagName)
    coll.tag = tagName;
  return coll;
}
function composeCollection(CN2, ctx, token, props, onError) {
  const tagToken = props.tag;
  const tagName = !tagToken ? null : ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg));
  if (token.type === "block-seq") {
    const { anchor, newlineAfterProp: nl } = props;
    const lastProp = anchor && tagToken ? anchor.offset > tagToken.offset ? anchor : tagToken : anchor ?? tagToken;
    if (lastProp && (!nl || nl.offset < lastProp.offset)) {
      const message = "Missing newline after block sequence props";
      onError(lastProp, "MISSING_CHAR", message);
    }
  }
  const expType = token.type === "block-map" ? "map" : token.type === "block-seq" ? "seq" : token.start.source === "{" ? "map" : "seq";
  if (!tagToken || !tagName || tagName === "!" || tagName === YAMLMap.tagName && expType === "map" || tagName === YAMLSeq.tagName && expType === "seq") {
    return resolveCollection(CN2, ctx, token, onError, tagName);
  }
  let tag = ctx.schema.tags.find((t) => t.tag === tagName && t.collection === expType);
  if (!tag) {
    const kt = ctx.schema.knownTags[tagName];
    if (kt?.collection === expType) {
      ctx.schema.tags.push(Object.assign({}, kt, { default: false }));
      tag = kt;
    } else {
      if (kt) {
        onError(tagToken, "BAD_COLLECTION_TYPE", `${kt.tag} used for ${expType} collection, but expects ${kt.collection ?? "scalar"}`, true);
      } else {
        onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, true);
      }
      return resolveCollection(CN2, ctx, token, onError, tagName);
    }
  }
  const coll = resolveCollection(CN2, ctx, token, onError, tagName, tag);
  const res = tag.resolve?.(coll, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg), ctx.options) ?? coll;
  const node = isNode(res) ? res : new Scalar(res);
  node.range = coll.range;
  node.tag = tagName;
  if (tag?.format)
    node.format = tag.format;
  return node;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/resolve-block-scalar.js
function resolveBlockScalar(ctx, scalar, onError) {
  const start = scalar.offset;
  const header = parseBlockScalarHeader(scalar, ctx.options.strict, onError);
  if (!header)
    return { value: "", type: null, comment: "", range: [start, start, start] };
  const type = header.mode === ">" ? Scalar.BLOCK_FOLDED : Scalar.BLOCK_LITERAL;
  const lines = scalar.source ? splitLines(scalar.source) : [];
  let chompStart = lines.length;
  for (let i = lines.length - 1; i >= 0; --i) {
    const content = lines[i][1];
    if (content === "" || content === "\r")
      chompStart = i;
    else
      break;
  }
  if (chompStart === 0) {
    const value2 = header.chomp === "+" && lines.length > 0 ? "\n".repeat(Math.max(1, lines.length - 1)) : "";
    let end2 = start + header.length;
    if (scalar.source)
      end2 += scalar.source.length;
    return { value: value2, type, comment: header.comment, range: [start, end2, end2] };
  }
  let trimIndent = scalar.indent + header.indent;
  let offset = scalar.offset + header.length;
  let contentStart = 0;
  for (let i = 0; i < chompStart; ++i) {
    const [indent, content] = lines[i];
    if (content === "" || content === "\r") {
      if (header.indent === 0 && indent.length > trimIndent)
        trimIndent = indent.length;
    } else {
      if (indent.length < trimIndent) {
        const message = "Block scalars with more-indented leading empty lines must use an explicit indentation indicator";
        onError(offset + indent.length, "MISSING_CHAR", message);
      }
      if (header.indent === 0)
        trimIndent = indent.length;
      contentStart = i;
      if (trimIndent === 0 && !ctx.atRoot) {
        const message = "Block scalar values in collections must be indented";
        onError(offset, "BAD_INDENT", message);
      }
      break;
    }
    offset += indent.length + content.length + 1;
  }
  for (let i = lines.length - 1; i >= chompStart; --i) {
    if (lines[i][0].length > trimIndent)
      chompStart = i + 1;
  }
  let value = "";
  let sep = "";
  let prevMoreIndented = false;
  for (let i = 0; i < contentStart; ++i)
    value += lines[i][0].slice(trimIndent) + "\n";
  for (let i = contentStart; i < chompStart; ++i) {
    let [indent, content] = lines[i];
    offset += indent.length + content.length + 1;
    const crlf = content[content.length - 1] === "\r";
    if (crlf)
      content = content.slice(0, -1);
    if (content && indent.length < trimIndent) {
      const src = header.indent ? "explicit indentation indicator" : "first line";
      const message = `Block scalar lines must not be less indented than their ${src}`;
      onError(offset - content.length - (crlf ? 2 : 1), "BAD_INDENT", message);
      indent = "";
    }
    if (type === Scalar.BLOCK_LITERAL) {
      value += sep + indent.slice(trimIndent) + content;
      sep = "\n";
    } else if (indent.length > trimIndent || content[0] === "	") {
      if (sep === " ")
        sep = "\n";
      else if (!prevMoreIndented && sep === "\n")
        sep = "\n\n";
      value += sep + indent.slice(trimIndent) + content;
      sep = "\n";
      prevMoreIndented = true;
    } else if (content === "") {
      if (sep === "\n")
        value += "\n";
      else
        sep = "\n";
    } else {
      value += sep + content;
      sep = " ";
      prevMoreIndented = false;
    }
  }
  switch (header.chomp) {
    case "-":
      break;
    case "+":
      for (let i = chompStart; i < lines.length; ++i)
        value += "\n" + lines[i][0].slice(trimIndent);
      if (value[value.length - 1] !== "\n")
        value += "\n";
      break;
    default:
      value += "\n";
  }
  const end = start + header.length + scalar.source.length;
  return { value, type, comment: header.comment, range: [start, end, end] };
}
function parseBlockScalarHeader({ offset, props }, strict2, onError) {
  if (props[0].type !== "block-scalar-header") {
    onError(props[0], "IMPOSSIBLE", "Block scalar header not found");
    return null;
  }
  const { source } = props[0];
  const mode = source[0];
  let indent = 0;
  let chomp = "";
  let error = -1;
  for (let i = 1; i < source.length; ++i) {
    const ch = source[i];
    if (!chomp && (ch === "-" || ch === "+"))
      chomp = ch;
    else {
      const n = Number(ch);
      if (!indent && n)
        indent = n;
      else if (error === -1)
        error = offset + i;
    }
  }
  if (error !== -1)
    onError(error, "UNEXPECTED_TOKEN", `Block scalar header includes extra characters: ${source}`);
  let hasSpace = false;
  let comment = "";
  let length = source.length;
  for (let i = 1; i < props.length; ++i) {
    const token = props[i];
    switch (token.type) {
      case "space":
        hasSpace = true;
      // fallthrough
      case "newline":
        length += token.source.length;
        break;
      case "comment":
        if (strict2 && !hasSpace) {
          const message = "Comments must be separated from other tokens by white space characters";
          onError(token, "MISSING_CHAR", message);
        }
        length += token.source.length;
        comment = token.source.substring(1);
        break;
      case "error":
        onError(token, "UNEXPECTED_TOKEN", token.message);
        length += token.source.length;
        break;
      /* istanbul ignore next should not happen */
      default: {
        const message = `Unexpected token in block scalar header: ${token.type}`;
        onError(token, "UNEXPECTED_TOKEN", message);
        const ts = token.source;
        if (ts && typeof ts === "string")
          length += ts.length;
      }
    }
  }
  return { mode, indent, chomp, comment, length };
}
function splitLines(source) {
  const split = source.split(/\n( *)/);
  const first = split[0];
  const m = first.match(/^( *)/);
  const line0 = m?.[1] ? [m[1], first.slice(m[1].length)] : ["", first];
  const lines = [line0];
  for (let i = 1; i < split.length; i += 2)
    lines.push([split[i], split[i + 1]]);
  return lines;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/resolve-flow-scalar.js
function resolveFlowScalar(scalar, strict2, onError) {
  const { offset, type, source, end } = scalar;
  let _type;
  let value;
  const _onError = (rel, code, msg) => onError(offset + rel, code, msg);
  switch (type) {
    case "scalar":
      _type = Scalar.PLAIN;
      value = plainValue(source, _onError);
      break;
    case "single-quoted-scalar":
      _type = Scalar.QUOTE_SINGLE;
      value = singleQuotedValue(source, _onError);
      break;
    case "double-quoted-scalar":
      _type = Scalar.QUOTE_DOUBLE;
      value = doubleQuotedValue(source, _onError);
      break;
    /* istanbul ignore next should not happen */
    default:
      onError(scalar, "UNEXPECTED_TOKEN", `Expected a flow scalar value, but found: ${type}`);
      return {
        value: "",
        type: null,
        comment: "",
        range: [offset, offset + source.length, offset + source.length]
      };
  }
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, strict2, onError);
  return {
    value,
    type: _type,
    comment: re.comment,
    range: [offset, valueEnd, re.offset]
  };
}
function plainValue(source, onError) {
  let badChar = "";
  switch (source[0]) {
    /* istanbul ignore next should not happen */
    case "	":
      badChar = "a tab character";
      break;
    case ",":
      badChar = "flow indicator character ,";
      break;
    case "%":
      badChar = "directive indicator character %";
      break;
    case "|":
    case ">": {
      badChar = `block scalar indicator ${source[0]}`;
      break;
    }
    case "@":
    case "`": {
      badChar = `reserved character ${source[0]}`;
      break;
    }
  }
  if (badChar)
    onError(0, "BAD_SCALAR_START", `Plain value cannot start with ${badChar}`);
  return foldLines(source);
}
function singleQuotedValue(source, onError) {
  if (source[source.length - 1] !== "'" || source.length === 1)
    onError(source.length, "MISSING_CHAR", "Missing closing 'quote");
  return foldLines(source.slice(1, -1)).replace(/''/g, "'");
}
function foldLines(source) {
  let first, line;
  try {
    first = new RegExp("(.*?)(?<![ 	])[ 	]*\r?\n", "sy");
    line = new RegExp("[ 	]*(.*?)(?:(?<![ 	])[ 	]*)?\r?\n", "sy");
  } catch {
    first = /(.*?)[ \t]*\r?\n/sy;
    line = /[ \t]*(.*?)[ \t]*\r?\n/sy;
  }
  let match = first.exec(source);
  if (!match)
    return source;
  let res = match[1];
  let sep = " ";
  let pos = first.lastIndex;
  line.lastIndex = pos;
  while (match = line.exec(source)) {
    if (match[1] === "") {
      if (sep === "\n")
        res += sep;
      else
        sep = "\n";
    } else {
      res += sep + match[1];
      sep = " ";
    }
    pos = line.lastIndex;
  }
  const last = /[ \t]*(.*)/sy;
  last.lastIndex = pos;
  match = last.exec(source);
  return res + sep + (match?.[1] ?? "");
}
function doubleQuotedValue(source, onError) {
  let res = "";
  for (let i = 1; i < source.length - 1; ++i) {
    const ch = source[i];
    if (ch === "\r" && source[i + 1] === "\n")
      continue;
    if (ch === "\n") {
      const { fold, offset } = foldNewline(source, i);
      res += fold;
      i = offset;
    } else if (ch === "\\") {
      let next = source[++i];
      const cc = escapeCodes[next];
      if (cc)
        res += cc;
      else if (next === "\n") {
        next = source[i + 1];
        while (next === " " || next === "	")
          next = source[++i + 1];
      } else if (next === "\r" && source[i + 1] === "\n") {
        next = source[++i + 1];
        while (next === " " || next === "	")
          next = source[++i + 1];
      } else if (next === "x" || next === "u" || next === "U") {
        const length = next === "x" ? 2 : next === "u" ? 4 : 8;
        res += parseCharCode(source, i + 1, length, onError);
        i += length;
      } else {
        const raw = source.substr(i - 1, 2);
        onError(i - 1, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
        res += raw;
      }
    } else if (ch === " " || ch === "	") {
      const wsStart = i;
      let next = source[i + 1];
      while (next === " " || next === "	")
        next = source[++i + 1];
      if (next !== "\n" && !(next === "\r" && source[i + 2] === "\n"))
        res += i > wsStart ? source.slice(wsStart, i + 1) : ch;
    } else {
      res += ch;
    }
  }
  if (source[source.length - 1] !== '"' || source.length === 1)
    onError(source.length, "MISSING_CHAR", 'Missing closing "quote');
  return res;
}
function foldNewline(source, offset) {
  let fold = "";
  let ch = source[offset + 1];
  while (ch === " " || ch === "	" || ch === "\n" || ch === "\r") {
    if (ch === "\r" && source[offset + 2] !== "\n")
      break;
    if (ch === "\n")
      fold += "\n";
    offset += 1;
    ch = source[offset + 1];
  }
  if (!fold)
    fold = " ";
  return { fold, offset };
}
var escapeCodes = {
  "0": "\0",
  // null character
  a: "\x07",
  // bell character
  b: "\b",
  // backspace
  e: "\x1B",
  // escape character
  f: "\f",
  // form feed
  n: "\n",
  // line feed
  r: "\r",
  // carriage return
  t: "	",
  // horizontal tab
  v: "\v",
  // vertical tab
  N: "\x85",
  // Unicode next line
  _: "\xA0",
  // Unicode non-breaking space
  L: "\u2028",
  // Unicode line separator
  P: "\u2029",
  // Unicode paragraph separator
  " ": " ",
  '"': '"',
  "/": "/",
  "\\": "\\",
  "	": "	"
};
function parseCharCode(source, offset, length, onError) {
  const cc = source.substr(offset, length);
  const ok = cc.length === length && /^[0-9a-fA-F]+$/.test(cc);
  const code = ok ? parseInt(cc, 16) : NaN;
  try {
    return String.fromCodePoint(code);
  } catch {
    const raw = source.substr(offset - 2, length + 2);
    onError(offset - 2, "BAD_DQ_ESCAPE", `Invalid escape sequence ${raw}`);
    return raw;
  }
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/compose-scalar.js
function composeScalar(ctx, token, tagToken, onError) {
  const { value, type, comment, range } = token.type === "block-scalar" ? resolveBlockScalar(ctx, token, onError) : resolveFlowScalar(token, ctx.options.strict, onError);
  const tagName = tagToken ? ctx.directives.tagName(tagToken.source, (msg) => onError(tagToken, "TAG_RESOLVE_FAILED", msg)) : null;
  let tag;
  if (ctx.options.stringKeys && ctx.atKey) {
    tag = ctx.schema[SCALAR];
  } else if (tagName)
    tag = findScalarTagByName(ctx.schema, value, tagName, tagToken, onError);
  else if (token.type === "scalar")
    tag = findScalarTagByTest(ctx, value, token, onError);
  else
    tag = ctx.schema[SCALAR];
  let scalar;
  try {
    const res = tag.resolve(value, (msg) => onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg), ctx.options);
    scalar = isScalar(res) ? res : new Scalar(res);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    onError(tagToken ?? token, "TAG_RESOLVE_FAILED", msg);
    scalar = new Scalar(value);
  }
  scalar.range = range;
  scalar.source = value;
  if (type)
    scalar.type = type;
  if (tagName)
    scalar.tag = tagName;
  if (tag.format)
    scalar.format = tag.format;
  if (comment)
    scalar.comment = comment;
  return scalar;
}
function findScalarTagByName(schema4, value, tagName, tagToken, onError) {
  if (tagName === "!")
    return schema4[SCALAR];
  const matchWithTest = [];
  for (const tag of schema4.tags) {
    if (!tag.collection && tag.tag === tagName) {
      if (tag.default && tag.test)
        matchWithTest.push(tag);
      else
        return tag;
    }
  }
  for (const tag of matchWithTest)
    if (tag.test?.test(value))
      return tag;
  const kt = schema4.knownTags[tagName];
  if (kt && !kt.collection) {
    schema4.tags.push(Object.assign({}, kt, { default: false, test: void 0 }));
    return kt;
  }
  onError(tagToken, "TAG_RESOLVE_FAILED", `Unresolved tag: ${tagName}`, tagName !== "tag:yaml.org,2002:str");
  return schema4[SCALAR];
}
function findScalarTagByTest({ atKey, directives, schema: schema4 }, value, token, onError) {
  const tag = schema4.tags.find((tag2) => (tag2.default === true || atKey && tag2.default === "key") && tag2.test?.test(value)) || schema4[SCALAR];
  if (schema4.compat) {
    const compat = schema4.compat.find((tag2) => tag2.default && tag2.test?.test(value)) ?? schema4[SCALAR];
    if (tag.tag !== compat.tag) {
      const ts = directives.tagString(tag.tag);
      const cs = directives.tagString(compat.tag);
      const msg = `Value may be parsed as either ${ts} or ${cs}`;
      onError(token, "TAG_RESOLVE_FAILED", msg, true);
    }
  }
  return tag;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/util-empty-scalar-position.js
function emptyScalarPosition(offset, before, pos) {
  if (before) {
    pos ?? (pos = before.length);
    for (let i = pos - 1; i >= 0; --i) {
      let st = before[i];
      switch (st.type) {
        case "space":
        case "comment":
        case "newline":
          offset -= st.source.length;
          continue;
      }
      st = before[++i];
      while (st?.type === "space") {
        offset += st.source.length;
        st = before[++i];
      }
      break;
    }
  }
  return offset;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/compose-node.js
var CN = { composeNode, composeEmptyNode };
function composeNode(ctx, token, props, onError) {
  const atKey = ctx.atKey;
  const { spaceBefore, comment, anchor, tag } = props;
  let node;
  let isSrcToken = true;
  switch (token.type) {
    case "alias":
      node = composeAlias(ctx, token, onError);
      if (anchor || tag)
        onError(token, "ALIAS_PROPS", "An alias node must not specify any properties");
      break;
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "block-scalar":
      node = composeScalar(ctx, token, tag, onError);
      if (anchor)
        node.anchor = anchor.source.substring(1);
      break;
    case "block-map":
    case "block-seq":
    case "flow-collection":
      try {
        node = composeCollection(CN, ctx, token, props, onError);
        if (anchor)
          node.anchor = anchor.source.substring(1);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        onError(token, "RESOURCE_EXHAUSTION", message);
      }
      break;
    default: {
      const message = token.type === "error" ? token.message : `Unsupported token (type: ${token.type})`;
      onError(token, "UNEXPECTED_TOKEN", message);
      isSrcToken = false;
    }
  }
  node ?? (node = composeEmptyNode(ctx, token.offset, void 0, null, props, onError));
  if (anchor && node.anchor === "")
    onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  if (atKey && ctx.options.stringKeys && (!isScalar(node) || typeof node.value !== "string" || node.tag && node.tag !== "tag:yaml.org,2002:str")) {
    const msg = "With stringKeys, all keys must be strings";
    onError(tag ?? token, "NON_STRING_KEY", msg);
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    if (token.type === "scalar" && token.source === "")
      node.comment = comment;
    else
      node.commentBefore = comment;
  }
  if (ctx.options.keepSourceTokens && isSrcToken)
    node.srcToken = token;
  return node;
}
function composeEmptyNode(ctx, offset, before, pos, { spaceBefore, comment, anchor, tag, end }, onError) {
  const token = {
    type: "scalar",
    offset: emptyScalarPosition(offset, before, pos),
    indent: -1,
    source: ""
  };
  const node = composeScalar(ctx, token, tag, onError);
  if (anchor) {
    node.anchor = anchor.source.substring(1);
    if (node.anchor === "")
      onError(anchor, "BAD_ALIAS", "Anchor cannot be an empty string");
  }
  if (spaceBefore)
    node.spaceBefore = true;
  if (comment) {
    node.comment = comment;
    node.range[2] = end;
  }
  return node;
}
function composeAlias({ options }, { offset, source, end }, onError) {
  const alias = new Alias(source.substring(1));
  if (alias.source === "")
    onError(offset, "BAD_ALIAS", "Alias cannot be an empty string");
  if (alias.source.endsWith(":"))
    onError(offset + source.length - 1, "BAD_ALIAS", "Alias ending in : is ambiguous", true);
  const valueEnd = offset + source.length;
  const re = resolveEnd(end, valueEnd, options.strict, onError);
  alias.range = [offset, valueEnd, re.offset];
  if (re.comment)
    alias.comment = re.comment;
  return alias;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/compose-doc.js
function composeDoc(options, directives, { offset, start, value, end }, onError) {
  const opts = Object.assign({ _directives: directives }, options);
  const doc = new Document(void 0, opts);
  const ctx = {
    atKey: false,
    atRoot: true,
    directives: doc.directives,
    options: doc.options,
    schema: doc.schema
  };
  const props = resolveProps(start, {
    indicator: "doc-start",
    next: value ?? end?.[0],
    offset,
    onError,
    parentIndent: 0,
    startOnNewline: true
  });
  if (props.found) {
    doc.directives.docStart = true;
    if (value && (value.type === "block-map" || value.type === "block-seq") && !props.hasNewline)
      onError(props.end, "MISSING_CHAR", "Block collection cannot start on same line with directives-end marker");
  }
  doc.contents = value ? composeNode(ctx, value, props, onError) : composeEmptyNode(ctx, props.end, start, null, props, onError);
  const contentEnd = doc.contents.range[2];
  const re = resolveEnd(end, contentEnd, false, onError);
  if (re.comment)
    doc.comment = re.comment;
  doc.range = [offset, contentEnd, re.offset];
  return doc;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/compose/composer.js
function getErrorPos(src) {
  if (typeof src === "number")
    return [src, src + 1];
  if (Array.isArray(src))
    return src.length === 2 ? src : [src[0], src[1]];
  const { offset, source } = src;
  return [offset, offset + (typeof source === "string" ? source.length : 1)];
}
function parsePrelude(prelude) {
  let comment = "";
  let atComment = false;
  let afterEmptyLine = false;
  for (let i = 0; i < prelude.length; ++i) {
    const source = prelude[i];
    switch (source[0]) {
      case "#":
        comment += (comment === "" ? "" : afterEmptyLine ? "\n\n" : "\n") + (source.substring(1) || " ");
        atComment = true;
        afterEmptyLine = false;
        break;
      case "%":
        if (prelude[i + 1]?.[0] !== "#")
          i += 1;
        atComment = false;
        break;
      default:
        if (!atComment)
          afterEmptyLine = true;
        atComment = false;
    }
  }
  return { comment, afterEmptyLine };
}
var Composer = class {
  constructor(options = {}) {
    this.doc = null;
    this.atDirectives = false;
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
    this.onError = (source, code, message, warning) => {
      const pos = getErrorPos(source);
      if (warning)
        this.warnings.push(new YAMLWarning(pos, code, message));
      else
        this.errors.push(new YAMLParseError(pos, code, message));
    };
    this.directives = new Directives({ version: options.version || "1.2" });
    this.options = options;
  }
  decorate(doc, afterDoc) {
    const { comment, afterEmptyLine } = parsePrelude(this.prelude);
    if (comment) {
      const dc = doc.contents;
      if (afterDoc) {
        doc.comment = doc.comment ? `${doc.comment}
${comment}` : comment;
      } else if (afterEmptyLine || doc.directives.docStart || !dc) {
        doc.commentBefore = comment;
      } else if (isCollection(dc) && !dc.flow && dc.items.length > 0) {
        let it = dc.items[0];
        if (isPair(it))
          it = it.key;
        const cb = it.commentBefore;
        it.commentBefore = cb ? `${comment}
${cb}` : comment;
      } else {
        const cb = dc.commentBefore;
        dc.commentBefore = cb ? `${comment}
${cb}` : comment;
      }
    }
    if (afterDoc) {
      for (let i = 0; i < this.errors.length; ++i)
        doc.errors.push(this.errors[i]);
      for (let i = 0; i < this.warnings.length; ++i)
        doc.warnings.push(this.warnings[i]);
    } else {
      doc.errors = this.errors;
      doc.warnings = this.warnings;
    }
    this.prelude = [];
    this.errors = [];
    this.warnings = [];
  }
  /**
   * Current stream status information.
   *
   * Mostly useful at the end of input for an empty stream.
   */
  streamInfo() {
    return {
      comment: parsePrelude(this.prelude).comment,
      directives: this.directives,
      errors: this.errors,
      warnings: this.warnings
    };
  }
  /**
   * Compose tokens into documents.
   *
   * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
   * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
   */
  *compose(tokens, forceDoc = false, endOffset = -1) {
    for (const token of tokens)
      yield* this.next(token);
    yield* this.end(forceDoc, endOffset);
  }
  /** Advance the composer by one CST token. */
  *next(token) {
    switch (token.type) {
      case "directive":
        this.directives.add(token.source, (offset, message, warning) => {
          const pos = getErrorPos(token);
          pos[0] += offset;
          this.onError(pos, "BAD_DIRECTIVE", message, warning);
        });
        this.prelude.push(token.source);
        this.atDirectives = true;
        break;
      case "document": {
        const doc = composeDoc(this.options, this.directives, token, this.onError);
        if (this.atDirectives && !doc.directives.docStart)
          this.onError(token, "MISSING_CHAR", "Missing directives-end/doc-start indicator line");
        this.decorate(doc, false);
        if (this.doc)
          yield this.doc;
        this.doc = doc;
        this.atDirectives = false;
        break;
      }
      case "byte-order-mark":
      case "space":
        break;
      case "comment":
      case "newline":
        this.prelude.push(token.source);
        break;
      case "error": {
        const msg = token.source ? `${token.message}: ${JSON.stringify(token.source)}` : token.message;
        const error = new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg);
        if (this.atDirectives || !this.doc)
          this.errors.push(error);
        else
          this.doc.errors.push(error);
        break;
      }
      case "doc-end": {
        if (!this.doc) {
          const msg = "Unexpected doc-end without preceding document";
          this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", msg));
          break;
        }
        this.doc.directives.docEnd = true;
        const end = resolveEnd(token.end, token.offset + token.source.length, this.doc.options.strict, this.onError);
        this.decorate(this.doc, true);
        if (end.comment) {
          const dc = this.doc.comment;
          this.doc.comment = dc ? `${dc}
${end.comment}` : end.comment;
        }
        this.doc.range[2] = end.offset;
        break;
      }
      default:
        this.errors.push(new YAMLParseError(getErrorPos(token), "UNEXPECTED_TOKEN", `Unsupported token ${token.type}`));
    }
  }
  /**
   * Call at end of input to yield any remaining document.
   *
   * @param forceDoc - If the stream contains no document, still emit a final document including any comments and directives that would be applied to a subsequent document.
   * @param endOffset - Should be set if `forceDoc` is also set, to set the document range end and to indicate errors correctly.
   */
  *end(forceDoc = false, endOffset = -1) {
    if (this.doc) {
      this.decorate(this.doc, true);
      yield this.doc;
      this.doc = null;
    } else if (forceDoc) {
      const opts = Object.assign({ _directives: this.directives }, this.options);
      const doc = new Document(void 0, opts);
      if (this.atDirectives)
        this.onError(endOffset, "MISSING_CHAR", "Missing directives-end indicator line");
      doc.range = [0, endOffset, endOffset];
      this.decorate(doc, false);
      yield doc;
    }
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/parse/cst-visit.js
var BREAK2 = Symbol("break visit");
var SKIP2 = Symbol("skip children");
var REMOVE2 = Symbol("remove item");
function visit2(cst, visitor) {
  if ("type" in cst && cst.type === "document")
    cst = { start: cst.start, value: cst.value };
  _visit(Object.freeze([]), cst, visitor);
}
visit2.BREAK = BREAK2;
visit2.SKIP = SKIP2;
visit2.REMOVE = REMOVE2;
visit2.itemAtPath = (cst, path) => {
  let item = cst;
  for (const [field, index] of path) {
    const tok = item?.[field];
    if (tok && "items" in tok) {
      item = tok.items[index];
    } else
      return void 0;
  }
  return item;
};
visit2.parentCollection = (cst, path) => {
  const parent = visit2.itemAtPath(cst, path.slice(0, -1));
  const field = path[path.length - 1][0];
  const coll = parent?.[field];
  if (coll && "items" in coll)
    return coll;
  throw new Error("Parent collection not found");
};
function _visit(path, item, visitor) {
  let ctrl = visitor(item, path);
  if (typeof ctrl === "symbol")
    return ctrl;
  for (const field of ["key", "value"]) {
    const token = item[field];
    if (token && "items" in token) {
      for (let i = 0; i < token.items.length; ++i) {
        const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
        if (typeof ci === "number")
          i = ci - 1;
        else if (ci === BREAK2)
          return BREAK2;
        else if (ci === REMOVE2) {
          token.items.splice(i, 1);
          i -= 1;
        }
      }
      if (typeof ctrl === "function" && field === "key")
        ctrl = ctrl(item, path);
    }
  }
  return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/parse/cst.js
var BOM = "\uFEFF";
var DOCUMENT = "";
var FLOW_END = "";
var SCALAR2 = "";
function tokenType(source) {
  switch (source) {
    case BOM:
      return "byte-order-mark";
    case DOCUMENT:
      return "doc-mode";
    case FLOW_END:
      return "flow-error-end";
    case SCALAR2:
      return "scalar";
    case "---":
      return "doc-start";
    case "...":
      return "doc-end";
    case "":
    case "\n":
    case "\r\n":
      return "newline";
    case "-":
      return "seq-item-ind";
    case "?":
      return "explicit-key-ind";
    case ":":
      return "map-value-ind";
    case "{":
      return "flow-map-start";
    case "}":
      return "flow-map-end";
    case "[":
      return "flow-seq-start";
    case "]":
      return "flow-seq-end";
    case ",":
      return "comma";
  }
  switch (source[0]) {
    case " ":
    case "	":
      return "space";
    case "#":
      return "comment";
    case "%":
      return "directive-line";
    case "*":
      return "alias";
    case "&":
      return "anchor";
    case "!":
      return "tag";
    case "'":
      return "single-quoted-scalar";
    case '"':
      return "double-quoted-scalar";
    case "|":
    case ">":
      return "block-scalar-header";
  }
  return null;
}

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/parse/lexer.js
function isEmpty(ch) {
  switch (ch) {
    case void 0:
    case " ":
    case "\n":
    case "\r":
    case "	":
      return true;
    default:
      return false;
  }
}
var hexDigits = new Set("0123456789ABCDEFabcdef");
var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
var flowIndicatorChars = new Set(",[]{}");
var invalidAnchorChars = new Set(" ,[]{}\n\r	");
var isNotAnchorChar = (ch) => !ch || invalidAnchorChars.has(ch);
var Lexer = class {
  constructor() {
    this.atEnd = false;
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    this.buffer = "";
    this.flowKey = false;
    this.flowLevel = 0;
    this.indentNext = 0;
    this.indentValue = 0;
    this.lineEndPos = null;
    this.next = null;
    this.pos = 0;
  }
  /**
   * Generate YAML tokens from the `source` string. If `incomplete`,
   * a part of the last line may be left as a buffer for the next call.
   *
   * @returns A generator of lexical tokens
   */
  *lex(source, incomplete = false) {
    if (source) {
      if (typeof source !== "string")
        throw TypeError("source is not a string");
      this.buffer = this.buffer ? this.buffer + source : source;
      this.lineEndPos = null;
    }
    this.atEnd = !incomplete;
    let next = this.next ?? "stream";
    while (next && (incomplete || this.hasChars(1)))
      next = yield* this.parseNext(next);
  }
  atLineEnd() {
    let i = this.pos;
    let ch = this.buffer[i];
    while (ch === " " || ch === "	")
      ch = this.buffer[++i];
    if (!ch || ch === "#" || ch === "\n")
      return true;
    if (ch === "\r")
      return this.buffer[i + 1] === "\n";
    return false;
  }
  charAt(n) {
    return this.buffer[this.pos + n];
  }
  continueScalar(offset) {
    let ch = this.buffer[offset];
    if (this.indentNext > 0) {
      let indent = 0;
      while (ch === " ")
        ch = this.buffer[++indent + offset];
      if (ch === "\r") {
        const next = this.buffer[indent + offset + 1];
        if (next === "\n" || !next && !this.atEnd)
          return offset + indent + 1;
      }
      return ch === "\n" || indent >= this.indentNext || !ch && !this.atEnd ? offset + indent : -1;
    }
    if (ch === "-" || ch === ".") {
      const dt = this.buffer.substr(offset, 3);
      if ((dt === "---" || dt === "...") && isEmpty(this.buffer[offset + 3]))
        return -1;
    }
    return offset;
  }
  getLine() {
    let end = this.lineEndPos;
    if (typeof end !== "number" || end !== -1 && end < this.pos) {
      end = this.buffer.indexOf("\n", this.pos);
      this.lineEndPos = end;
    }
    if (end === -1)
      return this.atEnd ? this.buffer.substring(this.pos) : null;
    if (this.buffer[end - 1] === "\r")
      end -= 1;
    return this.buffer.substring(this.pos, end);
  }
  hasChars(n) {
    return this.pos + n <= this.buffer.length;
  }
  setNext(state) {
    this.buffer = this.buffer.substring(this.pos);
    this.pos = 0;
    this.lineEndPos = null;
    this.next = state;
    return null;
  }
  peek(n) {
    return this.buffer.substr(this.pos, n);
  }
  *parseNext(next) {
    switch (next) {
      case "stream":
        return yield* this.parseStream();
      case "line-start":
        return yield* this.parseLineStart();
      case "block-start":
        return yield* this.parseBlockStart();
      case "doc":
        return yield* this.parseDocument();
      case "flow":
        return yield* this.parseFlowCollection();
      case "quoted-scalar":
        return yield* this.parseQuotedScalar();
      case "block-scalar":
        return yield* this.parseBlockScalar();
      case "plain-scalar":
        return yield* this.parsePlainScalar();
    }
  }
  *parseStream() {
    let line = this.getLine();
    if (line === null)
      return this.setNext("stream");
    if (line[0] === BOM) {
      yield* this.pushCount(1);
      line = line.substring(1);
    }
    if (line[0] === "%") {
      let dirEnd = line.length;
      let cs = line.indexOf("#");
      while (cs !== -1) {
        const ch = line[cs - 1];
        if (ch === " " || ch === "	") {
          dirEnd = cs - 1;
          break;
        } else {
          cs = line.indexOf("#", cs + 1);
        }
      }
      while (true) {
        const ch = line[dirEnd - 1];
        if (ch === " " || ch === "	")
          dirEnd -= 1;
        else
          break;
      }
      const n = (yield* this.pushCount(dirEnd)) + (yield* this.pushSpaces(true));
      yield* this.pushCount(line.length - n);
      this.pushNewline();
      return "stream";
    }
    if (this.atLineEnd()) {
      const sp = yield* this.pushSpaces(true);
      yield* this.pushCount(line.length - sp);
      yield* this.pushNewline();
      return "stream";
    }
    yield DOCUMENT;
    return yield* this.parseLineStart();
  }
  *parseLineStart() {
    const ch = this.charAt(0);
    if (!ch && !this.atEnd)
      return this.setNext("line-start");
    if (ch === "-" || ch === ".") {
      if (!this.atEnd && !this.hasChars(4))
        return this.setNext("line-start");
      const s = this.peek(3);
      if ((s === "---" || s === "...") && isEmpty(this.charAt(3))) {
        yield* this.pushCount(3);
        this.indentValue = 0;
        this.indentNext = 0;
        return s === "---" ? "doc" : "stream";
      }
    }
    this.indentValue = yield* this.pushSpaces(false);
    if (this.indentNext > this.indentValue && !isEmpty(this.charAt(1)))
      this.indentNext = this.indentValue;
    return yield* this.parseBlockStart();
  }
  *parseBlockStart() {
    const [ch0, ch1] = this.peek(2);
    if (!ch1 && !this.atEnd)
      return this.setNext("block-start");
    if ((ch0 === "-" || ch0 === "?" || ch0 === ":") && isEmpty(ch1)) {
      const n = (yield* this.pushCount(1)) + (yield* this.pushSpaces(true));
      this.indentNext = this.indentValue + 1;
      this.indentValue += n;
      return "block-start";
    }
    return "doc";
  }
  *parseDocument() {
    yield* this.pushSpaces(true);
    const line = this.getLine();
    if (line === null)
      return this.setNext("doc");
    let n = yield* this.pushIndicators();
    switch (line[n]) {
      case "#":
        yield* this.pushCount(line.length - n);
      // fallthrough
      case void 0:
        yield* this.pushNewline();
        return yield* this.parseLineStart();
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel = 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        return "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "doc";
      case '"':
      case "'":
        return yield* this.parseQuotedScalar();
      case "|":
      case ">":
        n += yield* this.parseBlockScalarHeader();
        n += yield* this.pushSpaces(true);
        yield* this.pushCount(line.length - n);
        yield* this.pushNewline();
        return yield* this.parseBlockScalar();
      default:
        return yield* this.parsePlainScalar();
    }
  }
  *parseFlowCollection() {
    let nl, sp;
    let indent = -1;
    do {
      nl = yield* this.pushNewline();
      if (nl > 0) {
        sp = yield* this.pushSpaces(false);
        this.indentValue = indent = sp;
      } else {
        sp = 0;
      }
      sp += yield* this.pushSpaces(true);
    } while (nl + sp > 0);
    const line = this.getLine();
    if (line === null)
      return this.setNext("flow");
    if (indent !== -1 && indent < this.indentNext && line[0] !== "#" || indent === 0 && (line.startsWith("---") || line.startsWith("...")) && isEmpty(line[3])) {
      const atFlowEndMarker = indent === this.indentNext - 1 && this.flowLevel === 1 && (line[0] === "]" || line[0] === "}");
      if (!atFlowEndMarker) {
        this.flowLevel = 0;
        yield FLOW_END;
        return yield* this.parseLineStart();
      }
    }
    let n = 0;
    while (line[n] === ",") {
      n += yield* this.pushCount(1);
      n += yield* this.pushSpaces(true);
      this.flowKey = false;
    }
    n += yield* this.pushIndicators();
    switch (line[n]) {
      case void 0:
        return "flow";
      case "#":
        yield* this.pushCount(line.length - n);
        return "flow";
      case "{":
      case "[":
        yield* this.pushCount(1);
        this.flowKey = false;
        this.flowLevel += 1;
        return "flow";
      case "}":
      case "]":
        yield* this.pushCount(1);
        this.flowKey = true;
        this.flowLevel -= 1;
        return this.flowLevel ? "flow" : "doc";
      case "*":
        yield* this.pushUntil(isNotAnchorChar);
        return "flow";
      case '"':
      case "'":
        this.flowKey = true;
        return yield* this.parseQuotedScalar();
      case ":": {
        const next = this.charAt(1);
        if (this.flowKey || isEmpty(next) || next === ",") {
          this.flowKey = false;
          yield* this.pushCount(1);
          yield* this.pushSpaces(true);
          return "flow";
        }
      }
      // fallthrough
      default:
        this.flowKey = false;
        return yield* this.parsePlainScalar();
    }
  }
  *parseQuotedScalar() {
    const quote2 = this.charAt(0);
    let end = this.buffer.indexOf(quote2, this.pos + 1);
    if (quote2 === "'") {
      while (end !== -1 && this.buffer[end + 1] === "'")
        end = this.buffer.indexOf("'", end + 2);
    } else {
      while (end !== -1) {
        let n = 0;
        while (this.buffer[end - 1 - n] === "\\")
          n += 1;
        if (n % 2 === 0)
          break;
        end = this.buffer.indexOf('"', end + 1);
      }
    }
    const qb = this.buffer.substring(0, end);
    let nl = qb.indexOf("\n", this.pos);
    if (nl !== -1) {
      while (nl !== -1) {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = qb.indexOf("\n", cs);
      }
      if (nl !== -1) {
        end = nl - (qb[nl - 1] === "\r" ? 2 : 1);
      }
    }
    if (end === -1) {
      if (!this.atEnd)
        return this.setNext("quoted-scalar");
      end = this.buffer.length;
    }
    yield* this.pushToIndex(end + 1, false);
    return this.flowLevel ? "flow" : "doc";
  }
  *parseBlockScalarHeader() {
    this.blockScalarIndent = -1;
    this.blockScalarKeep = false;
    let i = this.pos;
    while (true) {
      const ch = this.buffer[++i];
      if (ch === "+")
        this.blockScalarKeep = true;
      else if (ch > "0" && ch <= "9")
        this.blockScalarIndent = Number(ch) - 1;
      else if (ch !== "-")
        break;
    }
    return yield* this.pushUntil((ch) => isEmpty(ch) || ch === "#");
  }
  *parseBlockScalar() {
    let nl = this.pos - 1;
    let indent = 0;
    let ch;
    loop: for (let i2 = this.pos; ch = this.buffer[i2]; ++i2) {
      switch (ch) {
        case " ":
          indent += 1;
          break;
        case "\n":
          nl = i2;
          indent = 0;
          break;
        case "\r": {
          const next = this.buffer[i2 + 1];
          if (!next && !this.atEnd)
            return this.setNext("block-scalar");
          if (next === "\n")
            break;
        }
        // fallthrough
        default:
          break loop;
      }
    }
    if (!ch && !this.atEnd)
      return this.setNext("block-scalar");
    if (indent >= this.indentNext) {
      if (this.blockScalarIndent === -1)
        this.indentNext = indent;
      else {
        this.indentNext = this.blockScalarIndent + (this.indentNext === 0 ? 1 : this.indentNext);
      }
      do {
        const cs = this.continueScalar(nl + 1);
        if (cs === -1)
          break;
        nl = this.buffer.indexOf("\n", cs);
      } while (nl !== -1);
      if (nl === -1) {
        if (!this.atEnd)
          return this.setNext("block-scalar");
        nl = this.buffer.length;
      }
    }
    let i = nl + 1;
    ch = this.buffer[i];
    while (ch === " ")
      ch = this.buffer[++i];
    if (ch === "	") {
      while (ch === "	" || ch === " " || ch === "\r" || ch === "\n")
        ch = this.buffer[++i];
      nl = i - 1;
    } else if (!this.blockScalarKeep) {
      do {
        let i2 = nl - 1;
        let ch2 = this.buffer[i2];
        if (ch2 === "\r")
          ch2 = this.buffer[--i2];
        const lastChar = i2;
        while (ch2 === " ")
          ch2 = this.buffer[--i2];
        if (ch2 === "\n" && i2 >= this.pos && i2 + 1 + indent > lastChar)
          nl = i2;
        else
          break;
      } while (true);
    }
    yield SCALAR2;
    yield* this.pushToIndex(nl + 1, true);
    return yield* this.parseLineStart();
  }
  *parsePlainScalar() {
    const inFlow = this.flowLevel > 0;
    let end = this.pos - 1;
    let i = this.pos - 1;
    let ch;
    while (ch = this.buffer[++i]) {
      if (ch === ":") {
        const next = this.buffer[i + 1];
        if (isEmpty(next) || inFlow && flowIndicatorChars.has(next))
          break;
        end = i;
      } else if (isEmpty(ch)) {
        let next = this.buffer[i + 1];
        if (ch === "\r") {
          if (next === "\n") {
            i += 1;
            ch = "\n";
            next = this.buffer[i + 1];
          } else
            end = i;
        }
        if (next === "#" || inFlow && flowIndicatorChars.has(next))
          break;
        if (ch === "\n") {
          const cs = this.continueScalar(i + 1);
          if (cs === -1)
            break;
          i = Math.max(i, cs - 2);
        }
      } else {
        if (inFlow && flowIndicatorChars.has(ch))
          break;
        end = i;
      }
    }
    if (!ch && !this.atEnd)
      return this.setNext("plain-scalar");
    yield SCALAR2;
    yield* this.pushToIndex(end + 1, true);
    return inFlow ? "flow" : "doc";
  }
  *pushCount(n) {
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos += n;
      return n;
    }
    return 0;
  }
  *pushToIndex(i, allowEmpty) {
    const s = this.buffer.slice(this.pos, i);
    if (s) {
      yield s;
      this.pos += s.length;
      return s.length;
    } else if (allowEmpty)
      yield "";
    return 0;
  }
  *pushIndicators() {
    let n = 0;
    loop: while (true) {
      switch (this.charAt(0)) {
        case "!":
          n += yield* this.pushTag();
          n += yield* this.pushSpaces(true);
          continue loop;
        case "&":
          n += yield* this.pushUntil(isNotAnchorChar);
          n += yield* this.pushSpaces(true);
          continue loop;
        case "-":
        // this is an error
        case "?":
        // this is an error outside flow collections
        case ":": {
          const inFlow = this.flowLevel > 0;
          const ch1 = this.charAt(1);
          if (isEmpty(ch1) || inFlow && flowIndicatorChars.has(ch1)) {
            if (!inFlow)
              this.indentNext = this.indentValue + 1;
            else if (this.flowKey)
              this.flowKey = false;
            n += yield* this.pushCount(1);
            n += yield* this.pushSpaces(true);
            continue loop;
          }
        }
      }
      break loop;
    }
    return n;
  }
  *pushTag() {
    if (this.charAt(1) === "<") {
      let i = this.pos + 2;
      let ch = this.buffer[i];
      while (!isEmpty(ch) && ch !== ">")
        ch = this.buffer[++i];
      return yield* this.pushToIndex(ch === ">" ? i + 1 : i, false);
    } else {
      let i = this.pos + 1;
      let ch = this.buffer[i];
      while (ch) {
        if (tagChars.has(ch))
          ch = this.buffer[++i];
        else if (ch === "%" && hexDigits.has(this.buffer[i + 1]) && hexDigits.has(this.buffer[i + 2])) {
          ch = this.buffer[i += 3];
        } else
          break;
      }
      return yield* this.pushToIndex(i, false);
    }
  }
  *pushNewline() {
    const ch = this.buffer[this.pos];
    if (ch === "\n")
      return yield* this.pushCount(1);
    else if (ch === "\r" && this.charAt(1) === "\n")
      return yield* this.pushCount(2);
    else
      return 0;
  }
  *pushSpaces(allowTabs) {
    let i = this.pos - 1;
    let ch;
    do {
      ch = this.buffer[++i];
    } while (ch === " " || allowTabs && ch === "	");
    const n = i - this.pos;
    if (n > 0) {
      yield this.buffer.substr(this.pos, n);
      this.pos = i;
    }
    return n;
  }
  *pushUntil(test) {
    let i = this.pos;
    let ch = this.buffer[i];
    while (!test(ch))
      ch = this.buffer[++i];
    return yield* this.pushToIndex(i, false);
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/parse/line-counter.js
var LineCounter = class {
  constructor() {
    this.lineStarts = [];
    this.addNewLine = (offset) => this.lineStarts.push(offset);
    this.linePos = (offset) => {
      let low = 0;
      let high = this.lineStarts.length;
      while (low < high) {
        const mid = low + high >> 1;
        if (this.lineStarts[mid] < offset)
          low = mid + 1;
        else
          high = mid;
      }
      if (this.lineStarts[low] === offset)
        return { line: low + 1, col: 1 };
      if (low === 0)
        return { line: 0, col: offset };
      const start = this.lineStarts[low - 1];
      return { line: low, col: offset - start + 1 };
    };
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/parse/parser.js
function includesToken(list, type) {
  for (let i = 0; i < list.length; ++i)
    if (list[i].type === type)
      return true;
  return false;
}
function findNonEmptyIndex(list) {
  for (let i = 0; i < list.length; ++i) {
    switch (list[i].type) {
      case "space":
      case "comment":
      case "newline":
        break;
      default:
        return i;
    }
  }
  return -1;
}
function isFlowToken(token) {
  switch (token?.type) {
    case "alias":
    case "scalar":
    case "single-quoted-scalar":
    case "double-quoted-scalar":
    case "flow-collection":
      return true;
    default:
      return false;
  }
}
function getPrevProps(parent) {
  switch (parent.type) {
    case "document":
      return parent.start;
    case "block-map": {
      const it = parent.items[parent.items.length - 1];
      return it.sep ?? it.start;
    }
    case "block-seq":
      return parent.items[parent.items.length - 1].start;
    /* istanbul ignore next should not happen */
    default:
      return [];
  }
}
function getFirstKeyStartProps(prev) {
  if (prev.length === 0)
    return [];
  let i = prev.length;
  loop: while (--i >= 0) {
    switch (prev[i].type) {
      case "doc-start":
      case "explicit-key-ind":
      case "map-value-ind":
      case "seq-item-ind":
      case "newline":
        break loop;
    }
  }
  while (prev[++i]?.type === "space") {
  }
  return prev.splice(i, prev.length);
}
function arrayPushArray(target, source) {
  if (source.length < 1e5)
    Array.prototype.push.apply(target, source);
  else
    for (let i = 0; i < source.length; ++i)
      target.push(source[i]);
}
function fixFlowSeqItems(fc) {
  if (fc.start.type === "flow-seq-start") {
    for (const it of fc.items) {
      if (it.sep && !it.value && !includesToken(it.start, "explicit-key-ind") && !includesToken(it.sep, "map-value-ind")) {
        if (it.key)
          it.value = it.key;
        delete it.key;
        if (isFlowToken(it.value)) {
          if (it.value.end)
            arrayPushArray(it.value.end, it.sep);
          else
            it.value.end = it.sep;
        } else
          arrayPushArray(it.start, it.sep);
        delete it.sep;
      }
    }
  }
}
var Parser = class {
  /**
   * @param onNewLine - If defined, called separately with the start position of
   *   each new line (in `parse()`, including the start of input).
   */
  constructor(onNewLine) {
    this.atNewLine = true;
    this.atScalar = false;
    this.indent = 0;
    this.offset = 0;
    this.onKeyLine = false;
    this.stack = [];
    this.source = "";
    this.type = "";
    this.lexer = new Lexer();
    this.onNewLine = onNewLine;
  }
  /**
   * Parse `source` as a YAML stream.
   * If `incomplete`, a part of the last line may be left as a buffer for the next call.
   *
   * Errors are not thrown, but yielded as `{ type: 'error', message }` tokens.
   *
   * @returns A generator of tokens representing each directive, document, and other structure.
   */
  *parse(source, incomplete = false) {
    if (this.onNewLine && this.offset === 0)
      this.onNewLine(0);
    for (const lexeme of this.lexer.lex(source, incomplete))
      yield* this.next(lexeme);
    if (!incomplete)
      yield* this.end();
  }
  /**
   * Advance the parser by the `source` of one lexical token.
   */
  *next(source) {
    this.source = source;
    if (this.atScalar) {
      this.atScalar = false;
      yield* this.step();
      this.offset += source.length;
      return;
    }
    const type = tokenType(source);
    if (!type) {
      const message = `Not a YAML token: ${source}`;
      yield* this.pop({ type: "error", offset: this.offset, message, source });
      this.offset += source.length;
    } else if (type === "scalar") {
      this.atNewLine = false;
      this.atScalar = true;
      this.type = "scalar";
    } else {
      this.type = type;
      yield* this.step();
      switch (type) {
        case "newline":
          this.atNewLine = true;
          this.indent = 0;
          if (this.onNewLine)
            this.onNewLine(this.offset + source.length);
          break;
        case "space":
          if (this.atNewLine && source[0] === " ")
            this.indent += source.length;
          break;
        case "explicit-key-ind":
        case "map-value-ind":
        case "seq-item-ind":
          if (this.atNewLine)
            this.indent += source.length;
          break;
        case "doc-mode":
        case "flow-error-end":
          return;
        default:
          this.atNewLine = false;
      }
      this.offset += source.length;
    }
  }
  /** Call at end of input to push out any remaining constructions */
  *end() {
    while (this.stack.length > 0)
      yield* this.pop();
  }
  get sourceToken() {
    const st = {
      type: this.type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
    return st;
  }
  *step() {
    const top = this.peek(1);
    if (this.type === "doc-end" && top?.type !== "doc-end") {
      while (this.stack.length > 0)
        yield* this.pop();
      this.stack.push({
        type: "doc-end",
        offset: this.offset,
        source: this.source
      });
      return;
    }
    if (!top)
      return yield* this.stream();
    switch (top.type) {
      case "document":
        return yield* this.document(top);
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return yield* this.scalar(top);
      case "block-scalar":
        return yield* this.blockScalar(top);
      case "block-map":
        return yield* this.blockMap(top);
      case "block-seq":
        return yield* this.blockSequence(top);
      case "flow-collection":
        return yield* this.flowCollection(top);
      case "doc-end":
        return yield* this.documentEnd(top);
    }
    yield* this.pop();
  }
  peek(n) {
    return this.stack[this.stack.length - n];
  }
  *pop(error) {
    const token = error ?? this.stack.pop();
    if (!token) {
      const message = "Tried to pop an empty stack";
      yield { type: "error", offset: this.offset, source: "", message };
    } else if (this.stack.length === 0) {
      yield token;
    } else {
      const top = this.peek(1);
      if (token.type === "block-scalar") {
        token.indent = "indent" in top ? top.indent : 0;
      } else if (token.type === "flow-collection" && top.type === "document") {
        token.indent = 0;
      }
      if (token.type === "flow-collection")
        fixFlowSeqItems(token);
      switch (top.type) {
        case "document":
          top.value = token;
          break;
        case "block-scalar":
          top.props.push(token);
          break;
        case "block-map": {
          const it = top.items[top.items.length - 1];
          if (it.value) {
            top.items.push({ start: [], key: token, sep: [] });
            this.onKeyLine = true;
            return;
          } else if (it.sep) {
            it.value = token;
          } else {
            Object.assign(it, { key: token, sep: [] });
            this.onKeyLine = !it.explicitKey;
            return;
          }
          break;
        }
        case "block-seq": {
          const it = top.items[top.items.length - 1];
          if (it.value)
            top.items.push({ start: [], value: token });
          else
            it.value = token;
          break;
        }
        case "flow-collection": {
          const it = top.items[top.items.length - 1];
          if (!it || it.value)
            top.items.push({ start: [], key: token, sep: [] });
          else if (it.sep)
            it.value = token;
          else
            Object.assign(it, { key: token, sep: [] });
          return;
        }
        /* istanbul ignore next should not happen */
        default:
          yield* this.pop();
          yield* this.pop(token);
      }
      if ((top.type === "document" || top.type === "block-map" || top.type === "block-seq") && (token.type === "block-map" || token.type === "block-seq")) {
        const last = token.items[token.items.length - 1];
        if (last && !last.sep && !last.value && last.start.length > 0 && findNonEmptyIndex(last.start) === -1 && (token.indent === 0 || last.start.every((st) => st.type !== "comment" || st.indent < token.indent))) {
          if (top.type === "document")
            top.end = last.start;
          else
            top.items.push({ start: last.start });
          token.items.splice(-1, 1);
        }
      }
    }
  }
  *stream() {
    switch (this.type) {
      case "directive-line":
        yield { type: "directive", offset: this.offset, source: this.source };
        return;
      case "byte-order-mark":
      case "space":
      case "comment":
      case "newline":
        yield this.sourceToken;
        return;
      case "doc-mode":
      case "doc-start": {
        const doc = {
          type: "document",
          offset: this.offset,
          start: []
        };
        if (this.type === "doc-start")
          doc.start.push(this.sourceToken);
        this.stack.push(doc);
        return;
      }
    }
    yield {
      type: "error",
      offset: this.offset,
      message: `Unexpected ${this.type} token in YAML stream`,
      source: this.source
    };
  }
  *document(doc) {
    if (doc.value)
      return yield* this.lineEnd(doc);
    switch (this.type) {
      case "doc-start": {
        if (findNonEmptyIndex(doc.start) !== -1) {
          yield* this.pop();
          yield* this.step();
        } else
          doc.start.push(this.sourceToken);
        return;
      }
      case "anchor":
      case "tag":
      case "space":
      case "comment":
      case "newline":
        doc.start.push(this.sourceToken);
        return;
    }
    const bv = this.startBlockValue(doc);
    if (bv)
      this.stack.push(bv);
    else {
      yield {
        type: "error",
        offset: this.offset,
        message: `Unexpected ${this.type} token in YAML document`,
        source: this.source
      };
    }
  }
  *scalar(scalar) {
    if (this.type === "map-value-ind") {
      const prev = getPrevProps(this.peek(2));
      const start = getFirstKeyStartProps(prev);
      let sep;
      if (scalar.end) {
        sep = scalar.end;
        sep.push(this.sourceToken);
        delete scalar.end;
      } else
        sep = [this.sourceToken];
      const map2 = {
        type: "block-map",
        offset: scalar.offset,
        indent: scalar.indent,
        items: [{ start, key: scalar, sep }]
      };
      this.onKeyLine = true;
      this.stack[this.stack.length - 1] = map2;
    } else
      yield* this.lineEnd(scalar);
  }
  *blockScalar(scalar) {
    switch (this.type) {
      case "space":
      case "comment":
      case "newline":
        scalar.props.push(this.sourceToken);
        return;
      case "scalar":
        scalar.source = this.source;
        this.atNewLine = true;
        this.indent = 0;
        if (this.onNewLine) {
          let nl = this.source.indexOf("\n") + 1;
          while (nl !== 0) {
            this.onNewLine(this.offset + nl);
            nl = this.source.indexOf("\n", nl) + 1;
          }
        }
        yield* this.pop();
        break;
      /* istanbul ignore next should not happen */
      default:
        yield* this.pop();
        yield* this.step();
    }
  }
  *blockMap(map2) {
    const it = map2.items[map2.items.length - 1];
    switch (this.type) {
      case "newline":
        this.onKeyLine = false;
        if (it.value) {
          const end = "end" in it.value ? it.value.end : void 0;
          const last = Array.isArray(end) ? end[end.length - 1] : void 0;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            map2.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          it.start.push(this.sourceToken);
        }
        return;
      case "space":
      case "comment":
        if (it.value) {
          map2.items.push({ start: [this.sourceToken] });
        } else if (it.sep) {
          it.sep.push(this.sourceToken);
        } else {
          if (this.atIndentedComment(it.start, map2.indent)) {
            const prev = map2.items[map2.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              arrayPushArray(end, it.start);
              end.push(this.sourceToken);
              map2.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
    }
    if (this.indent >= map2.indent) {
      const atMapIndent = !this.onKeyLine && this.indent === map2.indent;
      const atNextItem = atMapIndent && (it.sep || it.explicitKey) && this.type !== "seq-item-ind";
      let start = [];
      if (atNextItem && it.sep && !it.value) {
        const nl = [];
        for (let i = 0; i < it.sep.length; ++i) {
          const st = it.sep[i];
          switch (st.type) {
            case "newline":
              nl.push(i);
              break;
            case "space":
              break;
            case "comment":
              if (st.indent > map2.indent)
                nl.length = 0;
              break;
            default:
              nl.length = 0;
          }
        }
        if (nl.length >= 2)
          start = it.sep.splice(nl[1]);
      }
      switch (this.type) {
        case "anchor":
        case "tag":
          if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map2.items.push({ start });
            this.onKeyLine = true;
          } else if (it.sep) {
            it.sep.push(this.sourceToken);
          } else {
            it.start.push(this.sourceToken);
          }
          return;
        case "explicit-key-ind":
          if (!it.sep && !it.explicitKey) {
            it.start.push(this.sourceToken);
            it.explicitKey = true;
          } else if (atNextItem || it.value) {
            start.push(this.sourceToken);
            map2.items.push({ start, explicitKey: true });
          } else {
            this.stack.push({
              type: "block-map",
              offset: this.offset,
              indent: this.indent,
              items: [{ start: [this.sourceToken], explicitKey: true }]
            });
          }
          this.onKeyLine = true;
          return;
        case "map-value-ind":
          if (it.explicitKey) {
            if (!it.sep) {
              if (includesToken(it.start, "newline")) {
                Object.assign(it, { key: null, sep: [this.sourceToken] });
              } else {
                const start2 = getFirstKeyStartProps(it.start);
                this.stack.push({
                  type: "block-map",
                  offset: this.offset,
                  indent: this.indent,
                  items: [{ start: start2, key: null, sep: [this.sourceToken] }]
                });
              }
            } else if (it.value) {
              map2.items.push({ start: [], key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start, key: null, sep: [this.sourceToken] }]
              });
            } else if (isFlowToken(it.key) && !includesToken(it.sep, "newline")) {
              const start2 = getFirstKeyStartProps(it.start);
              const key2 = it.key;
              const sep = it.sep;
              sep.push(this.sourceToken);
              delete it.key;
              delete it.sep;
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: start2, key: key2, sep }]
              });
            } else if (start.length > 0) {
              it.sep = it.sep.concat(start, this.sourceToken);
            } else {
              it.sep.push(this.sourceToken);
            }
          } else {
            if (!it.sep) {
              Object.assign(it, { key: null, sep: [this.sourceToken] });
            } else if (it.value || atNextItem) {
              map2.items.push({ start, key: null, sep: [this.sourceToken] });
            } else if (includesToken(it.sep, "map-value-ind")) {
              this.stack.push({
                type: "block-map",
                offset: this.offset,
                indent: this.indent,
                items: [{ start: [], key: null, sep: [this.sourceToken] }]
              });
            } else {
              it.sep.push(this.sourceToken);
            }
          }
          this.onKeyLine = true;
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (atNextItem || it.value) {
            map2.items.push({ start, key: fs, sep: [] });
            this.onKeyLine = true;
          } else if (it.sep) {
            this.stack.push(fs);
          } else {
            Object.assign(it, { key: fs, sep: [] });
            this.onKeyLine = true;
          }
          return;
        }
        default: {
          const bv = this.startBlockValue(map2);
          if (bv) {
            if (bv.type === "block-seq") {
              if (!it.explicitKey && it.sep && !includesToken(it.sep, "newline")) {
                yield* this.pop({
                  type: "error",
                  offset: this.offset,
                  message: "Unexpected block-seq-ind on same line with key",
                  source: this.source
                });
                return;
              }
            } else if (atMapIndent) {
              map2.items.push({ start });
            }
            this.stack.push(bv);
            return;
          }
        }
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *blockSequence(seq2) {
    const it = seq2.items[seq2.items.length - 1];
    switch (this.type) {
      case "newline":
        if (it.value) {
          const end = "end" in it.value ? it.value.end : void 0;
          const last = Array.isArray(end) ? end[end.length - 1] : void 0;
          if (last?.type === "comment")
            end?.push(this.sourceToken);
          else
            seq2.items.push({ start: [this.sourceToken] });
        } else
          it.start.push(this.sourceToken);
        return;
      case "space":
      case "comment":
        if (it.value)
          seq2.items.push({ start: [this.sourceToken] });
        else {
          if (this.atIndentedComment(it.start, seq2.indent)) {
            const prev = seq2.items[seq2.items.length - 2];
            const end = prev?.value?.end;
            if (Array.isArray(end)) {
              arrayPushArray(end, it.start);
              end.push(this.sourceToken);
              seq2.items.pop();
              return;
            }
          }
          it.start.push(this.sourceToken);
        }
        return;
      case "anchor":
      case "tag":
        if (it.value || this.indent <= seq2.indent)
          break;
        it.start.push(this.sourceToken);
        return;
      case "seq-item-ind":
        if (this.indent !== seq2.indent)
          break;
        if (it.value || includesToken(it.start, "seq-item-ind"))
          seq2.items.push({ start: [this.sourceToken] });
        else
          it.start.push(this.sourceToken);
        return;
    }
    if (this.indent > seq2.indent) {
      const bv = this.startBlockValue(seq2);
      if (bv) {
        this.stack.push(bv);
        return;
      }
    }
    yield* this.pop();
    yield* this.step();
  }
  *flowCollection(fc) {
    const it = fc.items[fc.items.length - 1];
    if (this.type === "flow-error-end") {
      let top;
      do {
        yield* this.pop();
        top = this.peek(1);
      } while (top?.type === "flow-collection");
    } else if (fc.end.length === 0) {
      switch (this.type) {
        case "comma":
        case "explicit-key-ind":
          if (!it || it.sep)
            fc.items.push({ start: [this.sourceToken] });
          else
            it.start.push(this.sourceToken);
          return;
        case "map-value-ind":
          if (!it || it.value)
            fc.items.push({ start: [], key: null, sep: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            Object.assign(it, { key: null, sep: [this.sourceToken] });
          return;
        case "space":
        case "comment":
        case "newline":
        case "anchor":
        case "tag":
          if (!it || it.value)
            fc.items.push({ start: [this.sourceToken] });
          else if (it.sep)
            it.sep.push(this.sourceToken);
          else
            it.start.push(this.sourceToken);
          return;
        case "alias":
        case "scalar":
        case "single-quoted-scalar":
        case "double-quoted-scalar": {
          const fs = this.flowScalar(this.type);
          if (!it || it.value)
            fc.items.push({ start: [], key: fs, sep: [] });
          else if (it.sep)
            this.stack.push(fs);
          else
            Object.assign(it, { key: fs, sep: [] });
          return;
        }
        case "flow-map-end":
        case "flow-seq-end":
          fc.end.push(this.sourceToken);
          return;
      }
      const bv = this.startBlockValue(fc);
      if (bv)
        this.stack.push(bv);
      else {
        yield* this.pop();
        yield* this.step();
      }
    } else {
      const parent = this.peek(2);
      if (parent.type === "block-map" && (this.type === "map-value-ind" && parent.indent === fc.indent || this.type === "newline" && !parent.items[parent.items.length - 1].sep)) {
        yield* this.pop();
        yield* this.step();
      } else if (this.type === "map-value-ind" && parent.type !== "flow-collection") {
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        fixFlowSeqItems(fc);
        const sep = fc.end.splice(1, fc.end.length);
        sep.push(this.sourceToken);
        const map2 = {
          type: "block-map",
          offset: fc.offset,
          indent: fc.indent,
          items: [{ start, key: fc, sep }]
        };
        this.onKeyLine = true;
        this.stack[this.stack.length - 1] = map2;
      } else {
        yield* this.lineEnd(fc);
      }
    }
  }
  flowScalar(type) {
    if (this.onNewLine) {
      let nl = this.source.indexOf("\n") + 1;
      while (nl !== 0) {
        this.onNewLine(this.offset + nl);
        nl = this.source.indexOf("\n", nl) + 1;
      }
    }
    return {
      type,
      offset: this.offset,
      indent: this.indent,
      source: this.source
    };
  }
  startBlockValue(parent) {
    switch (this.type) {
      case "alias":
      case "scalar":
      case "single-quoted-scalar":
      case "double-quoted-scalar":
        return this.flowScalar(this.type);
      case "block-scalar-header":
        return {
          type: "block-scalar",
          offset: this.offset,
          indent: this.indent,
          props: [this.sourceToken],
          source: ""
        };
      case "flow-map-start":
      case "flow-seq-start":
        return {
          type: "flow-collection",
          offset: this.offset,
          indent: this.indent,
          start: this.sourceToken,
          items: [],
          end: []
        };
      case "seq-item-ind":
        return {
          type: "block-seq",
          offset: this.offset,
          indent: this.indent,
          items: [{ start: [this.sourceToken] }]
        };
      case "explicit-key-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        start.push(this.sourceToken);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, explicitKey: true }]
        };
      }
      case "map-value-ind": {
        this.onKeyLine = true;
        const prev = getPrevProps(parent);
        const start = getFirstKeyStartProps(prev);
        return {
          type: "block-map",
          offset: this.offset,
          indent: this.indent,
          items: [{ start, key: null, sep: [this.sourceToken] }]
        };
      }
    }
    return null;
  }
  atIndentedComment(start, indent) {
    if (this.type !== "comment")
      return false;
    if (this.indent <= indent)
      return false;
    return start.every((st) => st.type === "newline" || st.type === "space");
  }
  *documentEnd(docEnd) {
    if (this.type !== "doc-mode") {
      if (docEnd.end)
        docEnd.end.push(this.sourceToken);
      else
        docEnd.end = [this.sourceToken];
      if (this.type === "newline")
        yield* this.pop();
    }
  }
  *lineEnd(token) {
    switch (this.type) {
      case "comma":
      case "doc-start":
      case "doc-end":
      case "flow-seq-end":
      case "flow-map-end":
      case "map-value-ind":
        yield* this.pop();
        yield* this.step();
        break;
      case "newline":
        this.onKeyLine = false;
      // fallthrough
      case "space":
      case "comment":
      default:
        if (token.end)
          token.end.push(this.sourceToken);
        else
          token.end = [this.sourceToken];
        if (this.type === "newline")
          yield* this.pop();
    }
  }
};

// ../../node_modules/.pnpm/yaml@2.9.0/node_modules/yaml/browser/dist/public-api.js
function parseOptions(options) {
  const prettyErrors = options.prettyErrors !== false;
  const lineCounter = options.lineCounter || prettyErrors && new LineCounter() || null;
  return { lineCounter, prettyErrors };
}
function parseDocument(source, options = {}) {
  const { lineCounter, prettyErrors } = parseOptions(options);
  const parser = new Parser(lineCounter?.addNewLine);
  const composer = new Composer(options);
  let doc = null;
  for (const _doc of composer.compose(parser.parse(source), true, source.length)) {
    if (!doc)
      doc = _doc;
    else if (doc.options.logLevel !== "silent") {
      doc.errors.push(new YAMLParseError(_doc.range.slice(0, 2), "MULTIPLE_DOCS", "Source contains multiple documents; please use YAML.parseAllDocuments()"));
      break;
    }
  }
  if (prettyErrors && lineCounter) {
    doc.errors.forEach(prettifyError(source, lineCounter));
    doc.warnings.forEach(prettifyError(source, lineCounter));
  }
  return doc;
}

// ../../schema/harness.v0.7.json
var harness_v0_7_default = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Harness file (spec v0.7, release 0.7.8)",
  description: "Structure of a resolved harness (spec sections 2, 2.1, 3, 5.1, 6, 8.2, 9.4, 12). Engines also check what a schema cannot express: ids unique across tools and handlers, tool names and aliases unique, a request's tools declared, host value names declared once, unique hook ids, hook references to declared handlers and tools, that every embedded schema compiles, the placeholders of the texts (8.2) and the host-value placeholders of hooks' with strings (2.1), a response format's schema (9.5), the with members a changed condition names and the hooks it names (5.5), a launched harness's validity and its join's form (3.2, 13.1).",
  type: "object",
  required: [
    "spec",
    "name",
    "prompt"
  ],
  additionalProperties: false,
  properties: {
    spec: {
      const: "harness/0.7.8"
    },
    name: {
      type: "string",
      minLength: 1
    },
    prompt: {
      type: "string"
    },
    tools: {
      type: "object",
      propertyNames: {
        $ref: "#/$defs/id",
        anyOf: [
          {
            const: "core_spawn"
          },
          {
            not: {
              pattern: "^core_"
            }
          }
        ]
      },
      properties: {
        core_spawn: {
          $ref: "#/$defs/spawn"
        }
      },
      additionalProperties: {
        $ref: "#/$defs/tool"
      }
    },
    handlers: {
      type: "object",
      propertyNames: {
        $ref: "#/$defs/id",
        not: {
          pattern: "^core_"
        }
      },
      additionalProperties: {
        $ref: "#/$defs/handler"
      }
    },
    hooks: {
      type: "array",
      items: {
        $ref: "#/$defs/hook"
      }
    },
    argument_text: {
      anyOf: [
        {
          enum: [
            "model_order",
            "sorted_ascii",
            "as_sent",
            "python_dumps"
          ]
        },
        {
          type: "object",
          required: [
            "form",
            "ascii"
          ],
          additionalProperties: false,
          properties: {
            form: {
              const: "python_dumps"
            },
            ascii: {
              type: "boolean"
            }
          }
        }
      ]
    },
    host_values: {
      type: "array",
      items: {
        anyOf: [
          {
            $ref: "#/$defs/value_name"
          },
          {
            type: "object",
            required: [
              "name"
            ],
            additionalProperties: false,
            properties: {
              name: {
                $ref: "#/$defs/value_name"
              },
              refresh: {
                const: "request"
              }
            }
          }
        ]
      }
    },
    texts: {
      type: "object",
      additionalProperties: false,
      properties: {
        unknown_tool: {
          type: "string"
        },
        invalid_arguments: {
          type: "string"
        },
        malformed_arguments: {
          type: "string"
        },
        tool_error: {
          type: "string"
        },
        over_reply_limit: {
          type: "string"
        },
        deferred_expired: {
          type: "string"
        }
      }
    },
    limits: {
      type: "object",
      additionalProperties: false,
      properties: {
        max_steps: {
          $ref: "#/$defs/count"
        },
        max_tool_calls: {
          $ref: "#/$defs/count"
        },
        max_depth: {
          $ref: "#/$defs/count"
        },
        max_continues: {
          $ref: "#/$defs/count"
        },
        max_hook_text: {
          $ref: "#/$defs/count"
        },
        timeout_ms: {
          $ref: "#/$defs/count"
        },
        max_context_text: {
          $ref: "#/$defs/count"
        }
      }
    },
    check_arguments: {
      $ref: "#/$defs/check_arguments"
    },
    name_match: {
      enum: [
        "exact",
        "normalized"
      ]
    },
    name_shown: {
      enum: [
        "model",
        "resolved"
      ]
    },
    tool_concurrency: {
      enum: [
        "sequential",
        "parallel"
      ]
    },
    request: {
      $ref: "#/$defs/request"
    },
    start: {
      enum: [
        "user",
        "request"
      ]
    },
    session: {
      $ref: "#/$defs/session"
    },
    tool_order: {
      enum: [
        "member",
        "activation"
      ]
    }
  },
  $defs: {
    id: {
      type: "string",
      pattern: "^[a-zA-Z0-9_-]{1,64}$"
    },
    count: {
      type: "integer",
      minimum: 0
    },
    message: {
      type: "object",
      required: [
        "role"
      ],
      additionalProperties: false,
      properties: {
        role: {
          enum: [
            "system",
            "developer",
            "user",
            "assistant"
          ]
        },
        group: {
          type: "string"
        },
        lead: {
          type: "boolean"
        }
      },
      if: {
        properties: {
          role: {
            const: "assistant"
          }
        }
      },
      then: {
        not: {
          anyOf: [
            {
              required: [
                "group"
              ]
            },
            {
              required: [
                "lead"
              ]
            }
          ]
        }
      }
    },
    schema: {
      type: "object",
      properties: {
        $schema: {
          enum: [
            "https://json-schema.org/draft/2020-12/schema",
            "http://json-schema.org/draft-07/schema#",
            "http://json-schema.org/draft-07/schema"
          ]
        }
      },
      $ref: "https://json-schema.org/draft/2020-12/schema"
    },
    tool: {
      type: "object",
      required: [
        "description",
        "input"
      ],
      additionalProperties: false,
      properties: {
        description: {
          type: "string"
        },
        input: {
          $ref: "#/$defs/schema"
        },
        output: {
          $ref: "#/$defs/schema"
        },
        check_arguments: {
          $ref: "#/$defs/check_arguments"
        },
        aliases: {
          type: "array",
          minItems: 1,
          uniqueItems: true,
          items: {
            type: "string",
            minLength: 1
          }
        },
        offered: {
          type: [
            "boolean",
            "string"
          ]
        },
        detach: {
          type: "boolean"
        },
        deliver: {
          enum: [
            "next_turn",
            "pending"
          ]
        },
        max_per_reply: {
          type: "integer",
          minimum: 1
        },
        launch: {
          type: "object"
        },
        task: {
          type: "string"
        },
        each: {
          type: "string"
        },
        max_concurrent: {
          type: "integer",
          minimum: 1
        },
        join: {
          $ref: "#/$defs/join"
        }
      },
      allOf: [
        {
          if: {
            required: [
              "deliver"
            ]
          },
          then: {
            required: [
              "detach"
            ],
            properties: {
              detach: {
                const: true
              }
            }
          }
        },
        {
          if: {
            anyOf: [
              {
                required: [
                  "task"
                ]
              },
              {
                required: [
                  "each"
                ]
              }
            ]
          },
          then: {
            required: [
              "launch"
            ]
          }
        },
        {
          if: {
            anyOf: [
              {
                required: [
                  "max_concurrent"
                ]
              },
              {
                required: [
                  "join"
                ]
              }
            ]
          },
          then: {
            required: [
              "each"
            ]
          }
        },
        {
          if: {
            required: [
              "each"
            ]
          },
          then: {
            required: [
              "join"
            ]
          }
        },
        {
          if: {
            required: [
              "launch"
            ]
          },
          then: {
            not: {
              required: [
                "detach"
              ]
            }
          }
        }
      ]
    },
    spawn: {
      type: "object",
      additionalProperties: false,
      properties: {
        description: {
          type: "string"
        }
      }
    },
    handler: {
      type: "object",
      additionalProperties: false,
      properties: {
        description: {
          type: "string"
        },
        input: {
          $ref: "#/$defs/schema"
        },
        detach: {
          type: "boolean"
        },
        deliver: {
          enum: [
            "next_turn",
            "pending"
          ]
        },
        history: {
          $ref: "#/$defs/history"
        },
        launch: {
          type: "object"
        },
        task: {
          type: "string"
        },
        each: {
          type: "string"
        },
        max_concurrent: {
          type: "integer",
          minimum: 1
        },
        join: {
          $ref: "#/$defs/join"
        }
      },
      allOf: [
        {
          if: {
            required: [
              "deliver"
            ]
          },
          then: {
            required: [
              "detach"
            ],
            properties: {
              detach: {
                const: true
              }
            }
          }
        },
        {
          if: {
            anyOf: [
              {
                required: [
                  "task"
                ]
              },
              {
                required: [
                  "each"
                ]
              }
            ]
          },
          then: {
            required: [
              "launch"
            ]
          }
        },
        {
          if: {
            anyOf: [
              {
                required: [
                  "max_concurrent"
                ]
              },
              {
                required: [
                  "join"
                ]
              }
            ]
          },
          then: {
            required: [
              "each"
            ]
          }
        },
        {
          if: {
            required: [
              "each"
            ]
          },
          then: {
            required: [
              "join"
            ]
          }
        },
        {
          if: {
            required: [
              "launch"
            ]
          },
          then: {
            not: {
              required: [
                "detach"
              ]
            }
          }
        }
      ]
    },
    hook: {
      type: "object",
      required: [
        "id",
        "on",
        "run"
      ],
      additionalProperties: false,
      properties: {
        id: {
          type: "string",
          pattern: "^[a-zA-Z0-9_.-]{1,64}$"
        },
        on: {
          enum: [
            "session_start",
            "user_prompt",
            "pre_request",
            "post_response",
            "pre_check",
            "pre_tool",
            "post_tool",
            "stop",
            "interrupt"
          ]
        },
        match: {
          anyOf: [
            {
              const: "*"
            },
            {
              $ref: "#/$defs/id"
            },
            {
              type: "array",
              minItems: 1,
              items: {
                $ref: "#/$defs/id"
              }
            }
          ]
        },
        run: {
          $ref: "#/$defs/id"
        },
        with: {
          type: "object"
        },
        on_failure: {
          enum: [
            "end",
            "skip"
          ]
        },
        refresh: {
          const: "request"
        },
        when: {
          $ref: "#/$defs/when"
        },
        cut: {
          $ref: "#/$defs/cut"
        }
      },
      allOf: [
        {
          if: {
            required: [
              "on"
            ],
            properties: {
              on: {
                enum: [
                  "session_start",
                  "user_prompt",
                  "pre_request",
                  "post_response",
                  "stop"
                ]
              }
            }
          },
          then: {
            not: {
              required: [
                "match"
              ]
            }
          }
        },
        {
          if: {
            required: [
              "on",
              "run"
            ],
            properties: {
              on: {
                enum: [
                  "session_start"
                ]
              },
              run: {
                pattern: "^core_"
              }
            }
          },
          then: {
            properties: {
              run: {
                const: "core_context"
              }
            }
          }
        },
        {
          if: {
            required: [
              "on",
              "run"
            ],
            properties: {
              on: {
                const: "pre_request"
              },
              run: {
                pattern: "^core_"
              }
            }
          },
          then: {
            properties: {
              run: {
                enum: [
                  "core_context",
                  "core_end"
                ]
              }
            }
          }
        },
        {
          if: {
            required: [
              "on",
              "run"
            ],
            properties: {
              on: {
                const: "post_response"
              },
              run: {
                pattern: "^core_"
              }
            }
          },
          then: {
            properties: {
              run: {
                const: "core_end"
              }
            }
          }
        },
        {
          if: {
            required: [
              "on"
            ],
            properties: {
              on: {
                enum: [
                  "pre_check"
                ]
              }
            }
          },
          then: {
            properties: {
              run: {
                not: {
                  pattern: "^core_"
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_called_since"
              }
            }
          },
          then: {
            required: [
              "with"
            ],
            properties: {
              with: {
                required: [
                  "tool"
                ],
                additionalProperties: false,
                properties: {
                  tool: {
                    anyOf: [
                      {
                        $ref: "#/$defs/id"
                      },
                      {
                        type: "array",
                        minItems: 1,
                        uniqueItems: true,
                        items: {
                          $ref: "#/$defs/id"
                        }
                      }
                    ]
                  },
                  since: {
                    anyOf: [
                      {
                        $ref: "#/$defs/id"
                      },
                      {
                        const: "@turn"
                      }
                    ]
                  }
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_last_result"
              }
            }
          },
          then: {
            required: [
              "with"
            ],
            properties: {
              with: {
                required: [
                  "tool",
                  "path",
                  "eq"
                ],
                additionalProperties: false,
                properties: {
                  tool: {
                    $ref: "#/$defs/id"
                  },
                  path: {
                    type: "string"
                  },
                  eq: true
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_count"
              }
            }
          },
          then: {
            required: [
              "with"
            ],
            properties: {
              with: {
                required: [
                  "tool",
                  "max"
                ],
                additionalProperties: false,
                properties: {
                  tool: {
                    $ref: "#/$defs/id"
                  },
                  max: {
                    $ref: "#/$defs/count"
                  }
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_deny"
              }
            }
          },
          then: {
            required: [
              "with"
            ],
            properties: {
              with: {
                required: [
                  "text"
                ],
                additionalProperties: false,
                properties: {
                  text: {
                    type: "string"
                  }
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_context"
              }
            }
          },
          then: {
            required: [
              "with"
            ],
            properties: {
              with: {
                required: [
                  "text"
                ],
                additionalProperties: false,
                properties: {
                  text: {
                    type: "string"
                  },
                  wrap: {
                    type: "boolean"
                  },
                  message: {
                    $ref: "#/$defs/message"
                  },
                  role: {
                    enum: [
                      "user",
                      "developer",
                      "system"
                    ]
                  },
                  join: {
                    type: "string"
                  },
                  lead: {
                    type: "boolean"
                  },
                  transient: {
                    enum: [
                      "request",
                      "until_tool"
                    ]
                  },
                  before: {
                    type: "boolean"
                  },
                  key: {
                    type: "string"
                  }
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run",
              "on"
            ],
            properties: {
              run: {
                const: "core_context"
              },
              on: {
                not: {
                  enum: [
                    "user_prompt",
                    "pre_request",
                    "stop"
                  ]
                }
              }
            }
          },
          then: {
            properties: {
              with: {
                not: {
                  required: [
                    "wrap"
                  ]
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run",
              "on"
            ],
            properties: {
              run: {
                const: "core_context"
              },
              on: {
                not: {
                  const: "session_start"
                }
              }
            }
          },
          then: {
            properties: {
              with: {
                not: {
                  required: [
                    "message"
                  ]
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_context"
              }
            }
          },
          then: {
            properties: {
              with: {
                if: {
                  anyOf: [
                    {
                      required: [
                        "role"
                      ]
                    },
                    {
                      required: [
                        "join"
                      ]
                    },
                    {
                      required: [
                        "lead"
                      ]
                    },
                    {
                      required: [
                        "transient"
                      ]
                    },
                    {
                      required: [
                        "before"
                      ]
                    }
                  ]
                },
                then: {
                  required: [
                    "wrap"
                  ],
                  properties: {
                    wrap: {
                      const: false
                    }
                  }
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "refresh"
            ]
          },
          then: {
            required: [
              "on",
              "run",
              "with"
            ],
            properties: {
              on: {
                const: "session_start"
              },
              run: {
                const: "core_context"
              },
              with: {
                required: [
                  "message"
                ]
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_context"
              }
            }
          },
          then: {
            properties: {
              with: {
                not: {
                  anyOf: [
                    {
                      required: [
                        "transient",
                        "join"
                      ]
                    },
                    {
                      required: [
                        "transient",
                        "lead"
                      ]
                    },
                    {
                      required: [
                        "before",
                        "join"
                      ]
                    },
                    {
                      required: [
                        "before",
                        "lead"
                      ]
                    }
                  ]
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "on"
            ],
            properties: {
              on: {
                not: {
                  enum: [
                    "pre_request",
                    "post_response",
                    "stop"
                  ]
                }
              }
            }
          },
          then: {
            not: {
              required: [
                "cut"
              ]
            }
          }
        },
        {
          if: {
            required: [
              "on"
            ],
            properties: {
              on: {
                not: {
                  enum: [
                    "pre_request",
                    "post_response",
                    "stop"
                  ]
                }
              }
            }
          },
          then: {
            properties: {
              when: {
                not: {
                  anyOf: [
                    {
                      type: "object",
                      required: [
                        "count"
                      ],
                      properties: {
                        count: {
                          const: "tokens"
                        }
                      }
                    },
                    {
                      type: "array",
                      contains: {
                        type: "object",
                        required: [
                          "count"
                        ],
                        properties: {
                          count: {
                            const: "tokens"
                          }
                        }
                      }
                    }
                  ]
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "on"
            ],
            properties: {
              on: {
                not: {
                  enum: [
                    "pre_request",
                    "post_response",
                    "stop",
                    "post_tool"
                  ]
                }
              }
            }
          },
          then: {
            properties: {
              when: {
                not: {
                  anyOf: [
                    {
                      type: "object",
                      required: [
                        "count"
                      ],
                      properties: {
                        count: {
                          const: "messages"
                        }
                      }
                    },
                    {
                      type: "array",
                      contains: {
                        type: "object",
                        required: [
                          "count"
                        ],
                        properties: {
                          count: {
                            const: "messages"
                          }
                        }
                      }
                    }
                  ]
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_end"
              }
            }
          },
          then: {
            properties: {
              on: {
                enum: [
                  "pre_request",
                  "post_response",
                  "post_tool",
                  "stop"
                ]
              },
              with: {
                additionalProperties: false,
                properties: {
                  text: {
                    type: "string"
                  }
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run",
              "on"
            ],
            properties: {
              run: {
                const: "core_context"
              },
              on: {
                not: {
                  const: "user_prompt"
                }
              }
            }
          },
          then: {
            properties: {
              with: {
                not: {
                  required: [
                    "before"
                  ]
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_replace"
              }
            }
          },
          then: {
            required: [
              "with"
            ],
            properties: {
              on: {
                const: "user_prompt"
              },
              with: {
                required: [
                  "text"
                ],
                additionalProperties: false,
                properties: {
                  text: {
                    type: "string"
                  },
                  key: {
                    type: "string"
                  }
                }
              }
            }
          }
        },
        {
          if: {
            required: [
              "run"
            ],
            properties: {
              run: {
                const: "core_defer"
              }
            }
          },
          then: {
            properties: {
              on: {
                const: "pre_tool"
              },
              with: {
                additionalProperties: false,
                properties: {
                  text: {
                    type: "string"
                  }
                }
              }
            }
          }
        }
      ]
    },
    value_name: {
      type: "string",
      pattern: "^[A-Z][A-Z0-9_]*$",
      not: {
        enum: [
          "CWD",
          "HOME",
          "DATE",
          "YEAR",
          "TIMEZONE",
          "OS",
          "MODEL",
          "PROVIDER"
        ]
      }
    },
    check_arguments: {
      enum: [
        "schema",
        "required",
        "none"
      ]
    },
    request: {
      type: "object",
      additionalProperties: false,
      properties: {
        max_tokens: {
          $ref: "#/$defs/count"
        },
        reasoning_effort: {
          type: "string"
        },
        tool_choice: {
          enum: [
            "auto",
            "none",
            "required"
          ]
        },
        tools: {
          type: "array",
          uniqueItems: true,
          items: {
            $ref: "#/$defs/id"
          }
        },
        temperature: {
          type: "number",
          minimum: 0
        },
        top_p: {
          type: "number",
          minimum: 0
        },
        n: {
          type: "integer",
          minimum: 1
        },
        response_format: {
          $ref: "#/$defs/response_format"
        },
        reply_check: {
          $ref: "#/$defs/reply_check"
        }
      }
    },
    mark: {
      anyOf: [
        {
          enum: [
            "@turn",
            "@reply",
            "@fired",
            "@compaction"
          ]
        },
        {
          $ref: "#/$defs/id"
        }
      ]
    },
    since: {
      anyOf: [
        {
          $ref: "#/$defs/mark"
        },
        {
          type: "array",
          minItems: 1,
          items: {
            $ref: "#/$defs/mark"
          }
        }
      ]
    },
    count_condition: {
      type: "object",
      required: [
        "count"
      ],
      additionalProperties: false,
      properties: {
        count: {
          enum: [
            "steps",
            "replies",
            "calls",
            "failed_calls",
            "fired",
            "messages",
            "tokens"
          ]
        },
        since: {
          $ref: "#/$defs/since"
        },
        min: {
          anyOf: [
            {
              $ref: "#/$defs/tokens_bound"
            },
            {
              type: "array",
              minItems: 1,
              items: {
                $ref: "#/$defs/tokens_bound"
              }
            }
          ]
        },
        max: {
          anyOf: [
            {
              $ref: "#/$defs/tokens_bound"
            },
            {
              type: "array",
              minItems: 1,
              items: {
                $ref: "#/$defs/tokens_bound"
              }
            }
          ]
        }
      },
      anyOf: [
        {
          required: [
            "min"
          ]
        },
        {
          required: [
            "max"
          ]
        }
      ],
      allOf: [
        {
          if: {
            properties: {
              count: {
                enum: [
                  "messages",
                  "tokens"
                ]
              }
            }
          },
          then: {
            not: {
              required: [
                "since"
              ]
            }
          }
        },
        {
          if: {
            properties: {
              count: {
                not: {
                  const: "tokens"
                }
              }
            }
          },
          then: {
            properties: {
              min: {
                type: "integer"
              },
              max: {
                type: "integer"
              }
            }
          }
        }
      ]
    },
    call_predicate: {
      type: "object",
      additionalProperties: false,
      properties: {
        tool: {
          anyOf: [
            {
              $ref: "#/$defs/id"
            },
            {
              type: "array",
              minItems: 1,
              uniqueItems: true,
              items: {
                $ref: "#/$defs/id"
              }
            }
          ]
        },
        ok: {
          type: "boolean"
        },
        malformed: {
          type: "boolean"
        },
        matches: {
          type: "string"
        }
      }
    },
    streak_condition: {
      type: "object",
      required: [
        "streak",
        "min"
      ],
      additionalProperties: false,
      properties: {
        streak: {
          enum: [
            "calls",
            "steps"
          ]
        },
        where: {
          $ref: "#/$defs/call_predicate"
        },
        same: {
          enum: [
            "call",
            "result"
          ]
        },
        since: {
          $ref: "#/$defs/since"
        },
        min: {
          type: "integer",
          minimum: 1
        }
      }
    },
    condition: {
      oneOf: [
        {
          $ref: "#/$defs/count_condition"
        },
        {
          $ref: "#/$defs/streak_condition"
        },
        {
          $ref: "#/$defs/changed_condition"
        }
      ]
    },
    when: {
      anyOf: [
        {
          $ref: "#/$defs/condition"
        },
        {
          type: "array",
          minItems: 1,
          items: {
            $ref: "#/$defs/condition"
          }
        }
      ]
    },
    cut: {
      type: "object",
      additionalProperties: false,
      properties: {
        tokens: {
          type: "integer",
          minimum: 1
        },
        messages: {
          type: "integer",
          minimum: 1
        },
        at: {
          enum: [
            "turn",
            "user",
            "any"
          ]
        }
      },
      oneOf: [
        {
          required: [
            "tokens"
          ]
        },
        {
          required: [
            "messages"
          ]
        }
      ]
    },
    history: {
      type: "object",
      additionalProperties: false,
      properties: {
        last: {
          type: "integer",
          minimum: 1
        },
        reasoning: {
          type: "boolean"
        },
        strip: {
          type: "string"
        },
        open_result: {
          type: "string"
        },
        ack: {
          type: "string"
        }
      }
    },
    tokens_bound: {
      anyOf: [
        {
          type: "integer",
          minimum: 0
        },
        {
          $ref: "#/$defs/window_bound"
        }
      ]
    },
    window_bound: {
      type: "object",
      required: [
        "window"
      ],
      additionalProperties: false,
      properties: {
        window: {
          type: "number",
          minimum: 0
        },
        less: {
          type: "integer",
          minimum: 0
        }
      }
    },
    response_format: {
      type: "object",
      required: [
        "name",
        "schema"
      ],
      additionalProperties: false,
      properties: {
        name: {
          type: "string",
          pattern: "^[a-zA-Z0-9_-]{1,64}$"
        },
        schema: {
          $ref: "#/$defs/schema"
        },
        strict: {
          type: "boolean"
        }
      }
    },
    changed_condition: {
      type: "object",
      required: [
        "changed"
      ],
      additionalProperties: false,
      properties: {
        changed: {
          type: "string",
          minLength: 1
        },
        of: {
          anyOf: [
            {
              type: "string",
              pattern: "^[a-zA-Z0-9_.-]{1,64}$"
            },
            {
              type: "array",
              minItems: 1,
              uniqueItems: true,
              items: {
                type: "string",
                pattern: "^[a-zA-Z0-9_.-]{1,64}$"
              }
            }
          ]
        }
      }
    },
    session: {
      type: "object",
      additionalProperties: false,
      properties: {
        history: {
          $ref: "#/$defs/session_history"
        }
      }
    },
    session_history: {
      type: "object",
      additionalProperties: false,
      properties: {
        each: {
          type: "array",
          minItems: 1,
          uniqueItems: true,
          items: {
            enum: [
              "task",
              "answer"
            ]
          }
        },
        last: {
          type: "integer",
          minimum: 1
        },
        strip: {
          type: "string"
        }
      }
    },
    reply_check: {
      type: "object",
      additionalProperties: false,
      properties: {
        schema: {
          $ref: "#/$defs/schema"
        },
        lenient: {
          anyOf: [
            {
              type: "boolean"
            },
            {
              type: "array",
              minItems: 1,
              uniqueItems: true,
              items: {
                enum: [
                  "fence",
                  "prose",
                  "literals",
                  "quotes",
                  "commas"
                ]
              }
            }
          ]
        }
      }
    },
    join: {
      anyOf: [
        {
          enum: [
            "all_allow",
            "any_allow",
            "majority",
            "collect"
          ]
        },
        {
          type: "object",
          required: [
            "quorum"
          ],
          additionalProperties: false,
          properties: {
            quorum: {
              type: "integer",
              minimum: 1
            }
          }
        },
        {
          type: "object",
          required: [
            "launch"
          ],
          additionalProperties: false,
          properties: {
            launch: {
              type: "object"
            }
          }
        }
      ]
    }
  }
};

// ../../engines/ts/src/values.ts
var LONE_SURROGATE = /\p{Cs}/u;
function canonical(value) {
  if (value === null) return "null";
  switch (typeof value) {
    case "boolean":
      return value ? "true" : "false";
    case "number":
      if (!Number.isFinite(value)) throw new Error("a non-finite number has no canonical form");
      return JSON.stringify(value);
    case "string":
      return quote(value);
    case "object": {
      if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
      const proto = Object.getPrototypeOf(value);
      if (proto !== Object.prototype && proto !== null) break;
      const obj = value;
      const members = Object.keys(obj).sort().map((k) => `${quote(k)}:${canonical(obj[k])}`);
      return `{${members.join(",")}}`;
    }
  }
  throw new Error(`not a JSON value: ${typeof value}`);
}
function quote(s) {
  if (LONE_SURROGATE.test(s)) throw new Error("a string with a lone surrogate has no canonical form");
  return JSON.stringify(s);
}
async function hash(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canonical(value)));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
var TRUNCATED = "\u2026[truncated]";
function excerpt(s, n) {
  const points = Array.from(s);
  return points.length <= n ? s : points.slice(0, n).join("") + TRUNCATED;
}
function argumentText(value, indented = false) {
  canonical(value);
  return indented ? JSON.stringify(value, null, 2) : JSON.stringify(value);
}
function readTokens(text) {
  let i = 0;
  const NUMBER = /-?(?:0|[1-9][0-9]*)(\.[0-9]+)?([eE][+-]?[0-9]+)?/y;
  const space = () => {
    while (i < text.length && " 	\n\r".includes(text[i])) i += 1;
  };
  const string2 = () => {
    let j = i + 1;
    while (j < text.length && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
    const s = JSON.parse(text.slice(i, j + 1));
    i = j + 1;
    return s;
  };
  const value = () => {
    space();
    const c = text[i];
    if (c === "{") {
      i += 1;
      const members = /* @__PURE__ */ new Map();
      space();
      if (text[i] === "}") {
        i += 1;
        return members;
      }
      for (; ; ) {
        space();
        const name = string2();
        space();
        i += 1;
        members.set(name, value());
        space();
        if (text[i++] === "}") return members;
      }
    }
    if (c === "[") {
      i += 1;
      const items = [];
      space();
      if (text[i] === "]") {
        i += 1;
        return items;
      }
      for (; ; ) {
        items.push(value());
        space();
        if (text[i++] === "]") return items;
      }
    }
    if (c === '"') return string2();
    for (const [word, v2] of [["true", true], ["false", false], ["null", null]]) {
      if (text.startsWith(word, i)) {
        i += word.length;
        return v2;
      }
    }
    NUMBER.lastIndex = i;
    const m = NUMBER.exec(text);
    if (m === null) throw new Error("not JSON");
    i = NUMBER.lastIndex;
    if (m[1] === void 0 && m[2] === void 0) return { int: m[0] === "-0" ? "0" : m[0] };
    return { float: Number(m[0]) };
  };
  const v = value();
  space();
  if (i !== text.length) throw new Error("not JSON");
  return v;
}
function pythonFloat(x) {
  if (x === 0) return Object.is(x, -0) ? "-0.0" : "0.0";
  if (x < 0) return `-${pythonFloat(-x)}`;
  const [mantissa, exp] = x.toExponential().split("e");
  const digits = mantissa.replace(".", "");
  const e = Number(exp);
  if (e < -4 || e >= 16) {
    const head = digits.length === 1 ? digits : `${digits[0]}.${digits.slice(1)}`;
    return `${head}e${e < 0 ? "-" : "+"}${String(Math.abs(e)).padStart(2, "0")}`;
  }
  const n = e + 1;
  if (n <= 0) return `0.${"0".repeat(-n)}${digits}`;
  if (n < digits.length) return `${digits.slice(0, n)}.${digits.slice(n)}`;
  return `${digits}${"0".repeat(n - digits.length)}.0`;
}
function pyQuote(s, ascii = true) {
  let out = '"';
  for (let k = 0; k < s.length; k += 1) {
    const u = s.charCodeAt(k);
    const c = s[k];
    if (c === '"') out += '\\"';
    else if (c === "\\") out += "\\\\";
    else if (c === "\n") out += "\\n";
    else if (c === "\r") out += "\\r";
    else if (c === "	") out += "\\t";
    else if (c === "\b") out += "\\b";
    else if (c === "\f") out += "\\f";
    else if (u >= 32 && (u <= 126 || !ascii)) out += c;
    else out += `\\u${u.toString(16).padStart(4, "0")}`;
  }
  return `${out}"`;
}
function byCodePoint(a, b) {
  const x = Array.from(a, (c) => c.codePointAt(0));
  const y = Array.from(b, (c) => c.codePointAt(0));
  for (let k = 0; k < Math.min(x.length, y.length); k += 1) if (x[k] !== y[k]) return x[k] - y[k];
  return x.length - y.length;
}
function writePython(v, newline, sorted, item, key2, ascii = true) {
  const w = (x, n) => writePython(x, n, sorted, item, key2, ascii);
  const q = (x) => pyQuote(x, ascii);
  if (v === null) return "null";
  if (v === true) return "true";
  if (v === false) return "false";
  if (typeof v === "string") return q(v);
  if (Array.isArray(v)) {
    if (v.length === 0) return "[]";
    if (newline === null) return `[${v.map((x) => w(x, null)).join(item)}]`;
    const inner = `${newline}  `;
    return `[${inner}${v.map((x) => w(x, inner)).join(`,${inner}`)}${newline}]`;
  }
  if (v instanceof Map) {
    if (v.size === 0) return "{}";
    const names = sorted ? [...v.keys()].sort(byCodePoint) : [...v.keys()];
    if (newline === null) return `{${names.map((k) => `${q(k)}${key2}${w(v.get(k), null)}`).join(item)}}`;
    const inner = `${newline}  `;
    return `{${inner}${names.map((k) => `${q(k)}: ${w(v.get(k), inner)}`).join(`,${inner}`)}${newline}}`;
  }
  return "int" in v ? v.int : pythonFloat(v.float);
}
function sortedAsciiText(raw, indented = false) {
  canonical(JSON.parse(raw));
  return writePython(readTokens(raw), indented ? "\n" : null, true, ",", ":");
}
function pythonDumpsText(raw, indented = false, ascii = true) {
  canonical(JSON.parse(raw));
  return writePython(readTokens(raw), indented ? "\n" : null, false, ", ", ": ", ascii);
}
function jsonEscaped(s) {
  return JSON.stringify(s).slice(1, -1);
}
var REPAIRS = ["fence", "prose", "literals", "quotes", "commas"];
var WS = " 	\n\r";
var SCALAR3 = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?|true|false|null/y;
var LITERALS = { True: "true", False: "false", None: "null" };
function trimWs(s) {
  let i = 0;
  let j = s.length;
  while (i < j && WS.includes(s[i])) i++;
  while (j > i && WS.includes(s[j - 1])) j--;
  return s.slice(i, j);
}
function strict(text) {
  try {
    canonical(JSON.parse(text));
    return true;
  } catch {
    return false;
  }
}
function fenced(text) {
  let start;
  const i = text.indexOf("```json");
  if (i >= 0) start = i + 7;
  else {
    const m = /```\r?\n/.exec(text);
    if (m === null) return null;
    start = m.index + 3;
  }
  const end = text.indexOf("```", start);
  return end < 0 ? null : trimWs(text.slice(start, end));
}
function leadingValue(text) {
  let i = 0;
  while (i < text.length && WS.includes(text[i])) i++;
  if (i >= text.length) return null;
  const ch = text[i];
  if (ch === "{" || ch === "[" || ch === '"') {
    let depth = 0;
    let j = i;
    const n = text.length;
    while (j < n) {
      const c = text[j];
      if (c === '"') {
        j++;
        while (j < n && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
        if (j >= n) return null;
        if (depth === 0) return text.slice(i, j + 1);
      } else if (c === "{" || c === "[") depth++;
      else if (c === "}" || c === "]") {
        depth--;
        if (depth === 0) return text.slice(i, j + 1);
      }
      j++;
    }
    return null;
  }
  SCALAR3.lastIndex = i;
  const m = SCALAR3.exec(text);
  return m === null ? null : text.slice(i, i + m[0].length);
}
var isWordStart = (c) => /^[A-Za-z_]$/.test(c);
var isWord = (c) => /^[A-Za-z0-9_]$/.test(c);
function repaired(text, repairs) {
  const out = [];
  let i = 0;
  const n = text.length;
  while (i < n) {
    const ch = text[i];
    if (ch === '"') {
      let j = i + 1;
      while (j < n && text[j] !== '"') j += text[j] === "\\" ? 2 : 1;
      j = Math.min(j + 1, n);
      out.push(text.slice(i, j));
      i = j;
    } else if (ch === "'" && repairs.includes("quotes")) {
      let j = i + 1;
      const buf = ['"'];
      let closed = false;
      while (j < n) {
        const d = text[j];
        if (d === "\\" && j + 1 < n) {
          buf.push(text[j + 1] === "'" ? "'" : text.slice(j, j + 2));
          j += 2;
        } else if (d === "'") {
          closed = true;
          j++;
          break;
        } else {
          buf.push(d === '"' ? '\\"' : d);
          j++;
        }
      }
      if (!closed) {
        out.push(text.slice(i));
        break;
      }
      out.push(buf.join("") + '"');
      i = j;
    } else if (ch === "," && repairs.includes("commas")) {
      let k = i + 1;
      while (k < n && WS.includes(text[k])) k++;
      if (!(k < n && (text[k] === "}" || text[k] === "]"))) out.push(ch);
      i++;
    } else if (isWordStart(ch)) {
      let j = i + 1;
      while (j < n && isWord(text[j])) j++;
      const word = text.slice(i, j);
      out.push(repairs.includes("literals") && Object.hasOwn(LITERALS, word) ? LITERALS[word] : word);
      i = j;
    } else {
      out.push(ch);
      i++;
    }
  }
  return out.join("");
}
function lenientRead(text, repairs) {
  const candidates = [text];
  if (repairs.includes("fence")) {
    const inner = fenced(text);
    if (inner !== null) candidates.push(inner);
  }
  const read = (c) => {
    if (strict(c)) return c;
    if (repairs.includes("prose")) {
      const v = leadingValue(c);
      if (v !== null && strict(v)) return v;
    }
    return null;
  };
  for (const c of candidates) {
    const r = read(c);
    if (r !== null) return r;
  }
  if (repairs.some((k) => k === "literals" || k === "quotes" || k === "commas")) {
    for (const c of candidates) {
      const r = read(repaired(c, repairs));
      if (r !== null) return r;
    }
  }
  return null;
}

// ../../engines/ts/src/log.ts
var TOP = { depth: 0 };
var Log = class {
  /** `onEntry` hears each entry as it is appended: a host that drives the run from outside (a hosted run) reads the
   * log as it grows. */
  constructor(onEntry) {
    this.onEntry = onEntry;
  }
  entries = [];
  /** Append an entry written by the run in `scope`. Absent members are left out by the caller. */
  append(scope, type, members) {
    const entry = { seq: this.entries.length + 1, type, ...members };
    if (scope.depth > 0) {
      entry.depth = scope.depth;
      entry.parent_call = scope.parent_call ?? null;
    }
    this.entries.push(entry);
    this.onEntry?.(entry);
    return entry;
  }
  /** JSON Lines: one canonical object per line, each line ending with "\n". */
  text() {
    return this.entries.map((e) => `${canonical(e)}
`).join("");
  }
};
function callId(assistantSeq, index) {
  return `c${assistantSeq}-${index}`;
}
function inScope(e, scope) {
  return (e.depth ?? 0) === scope.depth && (e.parent_call ?? void 0) === scope.parent_call;
}
function view(entries, scope, resolve = (n) => n) {
  const calls = /* @__PURE__ */ new Map();
  const out = [];
  let step = 0;
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "hook" && Array.isArray(e.call)) {
      for (const c of e.call) {
        calls.set(c.call_id, { step, tool: resolve(c.tool), args: c.args });
      }
      continue;
    }
    if (e.type === "assistant") {
      step = e.step;
      for (const c of e.tool_calls) {
        calls.set(c.call_id, { step: e.step, tool: resolve(c.tool), args: c.args });
      }
    } else if (e.type === "hook" && e.event === "post_response" && e.decision === "modify") {
      for (const c of e.calls) {
        const call = calls.get(c.call_id);
        if (call) call.tool = resolve(c.tool);
      }
    } else if (e.type === "hook" && typeof e.call_id === "string") {
      const call = calls.get(e.call_id);
      if (call && e.decision === "modify") call.args = e.args;
      if (call && e.decision === "deny") out.push({ ...call, ok: false, error: e.text });
    } else if (e.type === "tool_result") {
      const call = calls.get(e.call_id);
      if (!call) continue;
      out.push(e.ok ? { ...call, ok: true, result: e.result } : { ...call, ok: false, error: e.error });
    } else if (e.type === "interrupt") {
      out.push({ step: e.step, interrupt: { source: e.source, text: e.text } });
    } else if (e.type === "detached") {
      out.push({ step: e.step, detached: { id: e.id, text: e.text } });
    }
  }
  return out;
}

// ../../engines/ts/src/conditions.ts
function conditions(when) {
  if (when === void 0) return [];
  return Array.isArray(when) ? when : [when];
}
function stage(c) {
  if ("changed" in c) return 3;
  return "count" in c && c.count === "messages" ? 1 : "count" in c && c.count === "tokens" ? 2 : 0;
}
function needsTokens(hook) {
  return conditions(hook.when).some((c) => "count" in c && c.count === "tokens") || hook.cut?.tokens !== void 0;
}
function finishedCalls(entries, scope, resolve) {
  const calls = /* @__PURE__ */ new Map();
  const out = [];
  let step = 0;
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "hook" && Array.isArray(e.call)) {
      for (const c of e.call) {
        calls.set(c.call_id, { step, tool: resolve(c.tool), args: c.args, malformed: false, finished: false });
      }
      continue;
    }
    if (e.type === "assistant") {
      step = e.step;
      for (const c of e.tool_calls) {
        calls.set(c.call_id, { step: e.step, tool: resolve(c.tool), args: c.args, malformed: c.malformed !== void 0, finished: false });
      }
    } else if (e.type === "hook" && e.event === "post_response" && e.decision === "modify") {
      for (const c of e.calls) {
        const call = calls.get(c.call_id);
        if (call) call.tool = resolve(c.tool);
      }
    } else if (e.type === "hook" && typeof e.call_id === "string") {
      const call = calls.get(e.call_id);
      if (call && e.decision === "modify") call.args = e.args;
      if (call && e.decision === "deny") out.push({ ...call, seq: e.seq, finished: true, ok: false, error: e.text });
    } else if (e.type === "tool_result") {
      const call = calls.get(e.call_id);
      if (!call) continue;
      const done = e.ok ? { ok: true, result: e.result } : { ok: false, error: e.error };
      out.push({ ...call, seq: e.seq, finished: true, ...done });
    }
  }
  return out;
}
function markSeq(entries, scope, hookId, since) {
  if (since === void 0) return 0;
  const marks = Array.isArray(since) ? since : [since];
  let best = 0;
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    for (const m of marks) {
      let hit;
      if (m === "@turn") hit = e.type === "user";
      else if (m === "@reply") hit = e.type === "assistant";
      else if (m === "@fired") hit = e.type === "hook" && e.hook === hookId && e.decision !== "allow" && e.decision !== "failed";
      else if (m === "@compaction") {
        hit = e.type === "hook" && (e.decision === "replace_context" || e.decision === "retry" && e.replace_context !== void 0);
      } else hit = e.type === "tool_result" && e.tool === m && e.ok === true;
      if (hit) best = Math.max(best, e.seq);
    }
  }
  return best;
}
function count(c, entries, scope, hookId, calls) {
  const after = markSeq(entries, scope, hookId, c.since);
  if (c.count === "calls" || c.count === "failed_calls") {
    return calls.filter((x) => x.seq > after && (c.count === "calls" || !x.ok)).length;
  }
  let n = 0;
  for (const e of entries) {
    if (e.seq <= after || !inScope(e, scope)) continue;
    if (c.count === "steps" && e.type === "assistant") n++;
    else if (c.count === "replies" && e.type === "assistant" && (e.text !== "" || e.tool_calls.length > 0)) n++;
    else if (c.count === "fired" && e.type === "hook" && e.hook === hookId && e.decision !== "allow" && e.decision !== "failed") n++;
  }
  return n;
}
function inRange(n, c) {
  return (c.min === void 0 || n >= c.min) && (c.max === void 0 || n <= c.max);
}
function tokensInRange(counted, c) {
  const bound = (b) => {
    if (typeof b === "number") return b;
    return counted.window > 0 ? b.window * counted.window - (b.less ?? 0) : null;
  };
  for (const k of ["min", "max"]) {
    const given = c[k];
    if (given === void 0) continue;
    const bounds = (Array.isArray(given) ? given : [given]).map(bound).filter((b) => b !== null);
    if (bounds.length === 0) return false;
    if (k === "min" ? counted.tokens < Math.min(...bounds) : counted.tokens > Math.max(...bounds)) return false;
  }
  return true;
}
function resultText(item) {
  if (!item.ok) return item.error;
  return typeof item.result === "string" ? item.result : canonical(item.result);
}
function satisfies(item, where) {
  if (where.tool !== void 0 && ![where.tool].flat().includes(item.tool)) return false;
  if (where.ok !== void 0 && !(item.finished && item.ok === where.ok)) return false;
  if (where.malformed !== void 0 && item.malformed !== where.malformed) return false;
  if (where.matches !== void 0 && !(item.finished && new RegExp(where.matches, "u").test(resultText(item)))) return false;
  return true;
}
function key(item, same) {
  const k = [item.tool, canonical(item.args)];
  if (same === "result") {
    if (!item.finished) return null;
    k.push(item.ok, canonical(item.ok ? item.result : item.error));
  }
  return canonical(k);
}
function streak(c, entries, scope, hookId, calls, pending, currentStep) {
  const after = markSeq(entries, scope, hookId, c.since);
  const done = calls.filter((x) => x.seq > after);
  let items;
  if (c.streak === "calls") items = [...done.map((x) => [x]), ...pending.map((p) => [p])];
  else {
    const steps = /* @__PURE__ */ new Map();
    for (const x of done) {
      if (x.step === currentStep) continue;
      if (!steps.has(x.step)) steps.set(x.step, []);
      steps.get(x.step).push(x);
    }
    items = [...steps.keys()].sort((a, b) => a - b).map((s) => steps.get(s));
    if (pending.length > 0) items.push(pending);
  }
  if (items.length === 0) return 0;
  const same = c.same;
  const newest = same ? items.at(-1).map((x) => key(x, same)) : null;
  let n = 0;
  for (const it of [...items].reverse()) {
    if (c.where !== void 0 && !it.every((x) => satisfies(x, c.where))) break;
    if (same && (newest.includes(null) || canonical(it.map((x) => key(x, same))) !== canonical(newest))) break;
    n++;
  }
  return n;
}
function cutPoint(cut, context, head, sizes) {
  const at2 = cut.at ?? "turn";
  const n = context.length;
  const point = (i) => {
    const role = context[i].role;
    return at2 === "turn" ? role !== "tool" : at2 === "user" ? role === "user" : true;
  };
  const points = [];
  for (let i = head; i < n; i++) if (point(i)) points.push(i);
  const budget = cut.tokens ?? cut.messages;
  let index;
  if (points.length === 0) index = head;
  else {
    index = points[0];
    let acc = 0;
    for (let i = n - 1; i >= head; i--) {
      acc += sizes ? sizes[i - head] : 1;
      if (acc >= budget) {
        index = points.find((p) => p >= i) ?? points.at(-1);
        break;
      }
    }
  }
  const out = { index, keep: n - index };
  if (index < n && context[index].role !== "user") {
    for (let j = index - 1; j >= head; j--) {
      if (context[j].role === "user") {
        out.turn_start = j;
        break;
      }
    }
  }
  return out;
}
function selectHistory(context, decl) {
  let msgs = context.map((m) => ({ ...m }));
  if (decl.last !== void 0) {
    let i = msgs.length;
    let k = 0;
    while (i > 0 && k < decl.last) {
      if (msgs[i - 1].role === "tool") while (i > 0 && msgs[i - 1].role === "tool") i--;
      else i--;
      k++;
    }
    msgs = msgs.slice(i);
  }
  if (decl.reasoning === false) {
    msgs = msgs.map((m) => {
      if (m.role !== "assistant") return m;
      const { reasoning: _r, reasoning_opaque: _o, ...rest } = m;
      return rest;
    });
  }
  if (decl.strip !== void 0) {
    const pattern = new RegExp(decl.strip, "gu");
    const kept = [];
    for (const original of msgs) {
      if (original.role === "tool") {
        kept.push(original);
        continue;
      }
      const m = { ...original };
      if (m.parts !== void 0) {
        const parts = m.parts.map((p) => p.replace(pattern, "").trim()).filter((p) => p !== "");
        if (parts.length > 0) {
          m.parts = parts;
          m.text = parts.join("\n\n");
        } else {
          delete m.parts;
          m.text = "";
        }
      } else m.text = m.text.replace(pattern, "").trim();
      if (m.text === "" && !(m.role === "assistant" && m.tool_calls.length > 0)) continue;
      kept.push(m);
    }
    msgs = kept;
  }
  if (msgs.length === 0) return msgs;
  const last = msgs.at(-1);
  if (decl.open_result !== void 0 && last.role === "assistant" && last.tool_calls.length > 0) {
    for (const c of last.tool_calls) msgs.push({ role: "tool", call_id: c.call_id, tool: c.tool, text: decl.open_result });
  }
  if (decl.ack !== void 0 && msgs.at(-1).role !== "assistant") msgs.push({ role: "assistant", text: decl.ack, tool_calls: [] });
  return msgs;
}
function sessionHistory(runs, decl) {
  const chosen = decl.last !== void 0 ? runs.slice(Math.max(0, runs.length - decl.last)) : runs;
  const each = decl.each ?? ["task", "answer"];
  let msgs = [];
  for (const r of chosen) {
    if (each.includes("task")) msgs.push({ role: "user", text: r.task });
    if (each.includes("answer")) msgs.push({ role: "assistant", text: r.answer, tool_calls: [] });
  }
  if (decl.strip !== void 0) {
    const pattern = new RegExp(decl.strip, "gu");
    msgs = msgs.map((m) => ({ ...m, text: m.text.replace(pattern, "").trim() }));
  }
  return msgs;
}
var isObject2 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var only = (m, allowed) => Object.keys(m).every((k) => allowed.includes(k));
function isMessage(m) {
  if (!isObject2(m) || typeof m.text !== "string") return false;
  if (m.parts !== void 0 && !(Array.isArray(m.parts) && m.parts.length > 0 && m.parts.every((p) => typeof p === "string"))) return false;
  if (m.role === "user" || m.role === "developer" || m.role === "system") return only(m, ["role", "text", "parts"]);
  if (m.role === "assistant") {
    return only(m, ["role", "text", "tool_calls", "reasoning", "reasoning_opaque"]) && Array.isArray(m.tool_calls) && m.tool_calls.every((c) => isObject2(c) && typeof c.call_id === "string" && typeof c.tool === "string" && "args" in c && only(c, ["call_id", "tool", "args", "args_text"])) && (m.reasoning === void 0 || typeof m.reasoning === "string");
  }
  if (m.role === "tool") {
    return only(m, ["role", "text", "call_id", "tool", "ok"]) && typeof m.call_id === "string" && typeof m.tool === "string" && (m.ok === void 0 || m.ok === false);
  }
  return false;
}

// ../../engines/ts/src/schema.ts
var DRAFT_07 = ["http://json-schema.org/draft-07/schema#", "http://json-schema.org/draft-07/schema"];
function compileSchema(schema4) {
  const ajv2 = new Ajv2020({ strict: false, validateSchema: false, validateFormats: false });
  const { $schema, ...rest } = schema4;
  const validate2 = ajv2.compile(DRAFT_07.includes($schema) ? rest : schema4);
  return (value) => validate2(value) === true;
}
var TYPE_NAMES = {
  string: "a string",
  integer: "an integer",
  number: "a number",
  boolean: "a boolean",
  object: "an object",
  array: "an array",
  null: "null"
};
var isObject3 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
var isNumber = (v) => typeof v === "number";
var ordered = (names) => [...names].sort();
function hasType(v, t) {
  switch (t) {
    case "string":
      return typeof v === "string";
    case "integer":
      return isNumber(v) && Number.isInteger(v);
    case "number":
      return isNumber(v);
    case "boolean":
      return typeof v === "boolean";
    case "object":
      return isObject3(v);
    case "array":
      return Array.isArray(v);
    case "null":
      return v === null;
    default:
      return false;
  }
}
function memberReason(p, v) {
  if (p === false) return "not allowed";
  if (!isObject3(p)) return null;
  const types = typeof p.type === "string" ? [p.type] : p.type;
  if (Array.isArray(types) && types.length > 0 && !types.some((t) => hasType(v, String(t)))) {
    return "must be " + types.map((t) => TYPE_NAMES[String(t)] ?? String(t)).join(" or ");
  }
  if (Array.isArray(p.enum) && !p.enum.map((e) => canonical(e)).includes(canonical(v))) {
    return "must be one of " + p.enum.map((e) => canonical(e)).join(", ");
  }
  if (Object.hasOwn(p, "const") && canonical(p.const) !== canonical(v)) return "must be " + canonical(p.const);
  if (typeof v === "string") {
    const k = [...v].length;
    if (isNumber(p.minLength) && k < p.minLength) return `at least ${canonical(p.minLength)} characters (it has ${k})`;
    if (isNumber(p.maxLength) && k > p.maxLength) return `at most ${canonical(p.maxLength)} characters (it has ${k})`;
    if (typeof p.pattern === "string" && !new RegExp(p.pattern, "u").test(v)) return `must match the pattern ${p.pattern}`;
  }
  if (isNumber(v)) {
    const rows = [
      ["minimum", (n) => v < n, "at least"],
      ["exclusiveMinimum", (n) => v <= n, "more than"],
      ["maximum", (n) => v > n, "at most"],
      ["exclusiveMaximum", (n) => v >= n, "less than"]
    ];
    for (const [key2, fails, word] of rows) {
      const n = p[key2];
      if (isNumber(n) && fails(n)) return `${word} ${canonical(n)}`;
    }
  }
  if (Array.isArray(v)) {
    const k = v.length;
    if (isNumber(p.minItems) && k < p.minItems) return `at least ${canonical(p.minItems)} items (it has ${k})`;
    if (isNumber(p.maxItems) && k > p.maxItems) return `at most ${canonical(p.maxItems)} items (it has ${k})`;
  }
  return null;
}
function argumentReasons(schema4, args) {
  if (!isObject3(schema4)) return "does not match the input schema";
  if (schema4.type === "object" && !isObject3(args)) return "the arguments must be a JSON object";
  const out = [];
  if (isObject3(args)) {
    const props = isObject3(schema4.properties) ? schema4.properties : {};
    for (const name of Array.isArray(schema4.required) ? schema4.required : []) {
      if (typeof name === "string" && !Object.hasOwn(args, name)) out.push(`missing required member ${name}`);
    }
    if (schema4.additionalProperties === false && !Object.hasOwn(schema4, "patternProperties")) {
      const names = ordered(Object.keys(props)).join(", ");
      for (const name of ordered(Object.keys(args))) {
        if (!Object.hasOwn(props, name)) out.push(`unknown member ${name} ` + (names ? `(members: ${names})` : "(no members)"));
      }
    }
    for (const name of ordered(Object.keys(args))) {
      if (Object.hasOwn(props, name)) {
        const reason = memberReason(props[name], args[name]);
        if (reason !== null) out.push(`${name}: ${reason}`);
      }
    }
  }
  return out.length ? out.join("; ") : "does not match the input schema";
}
function requiredReasons(schema4, args) {
  if (!isObject3(args)) return ["the arguments must be a JSON object"];
  const required = isObject3(schema4) && Array.isArray(schema4.required) ? schema4.required : [];
  return required.filter((n) => typeof n === "string" && !Object.hasOwn(args, n)).map((n) => `missing required member ${n}`);
}

// ../../engines/ts/src/harness.ts
var VOTES = ["all_allow", "any_allow", "majority"];
var SPEC = "harness/0.7.8";
var TEXTS = {
  unknown_tool: { placeholders: ["tool", "args", "args_indented", "host"], default: "invalid arguments: unknown tool" },
  invalid_arguments: { placeholders: ["tool", "args", "args_indented", "reasons"], default: "invalid arguments: {reasons}" },
  malformed_arguments: {
    placeholders: ["tool", "text", "parse_error"],
    default: "invalid arguments: the arguments must be a JSON object"
  },
  tool_error: { placeholders: ["error"] },
  over_reply_limit: { placeholders: ["tool", "max"], default: "{tool} was not run: at most {max} calls of it per reply" },
  deferred_expired: { placeholders: ["tool"], default: "{tool} was not run: no answer came in time" }
};
var PLACEHOLDER = /\{([a-z_]+)(:json)?\}/g;
function fill(template, values) {
  return template.replace(PLACEHOLDER, (whole, name, json) => {
    if (!Object.hasOwn(values, name)) return whole;
    return json ? jsonEscaped(values[name]) : values[name];
  });
}
function normalizedName(name) {
  return name.replace(/[A-Z]/g, (c) => c.toLowerCase()).replaceAll("_", "");
}
function resolveTool(h, name) {
  const tools = h.tools ?? {};
  if (Object.hasOwn(tools, name)) return name;
  for (const [id, t] of Object.entries(tools)) if ((t.aliases ?? []).includes(name)) return id;
  if (h.name_match === "normalized") {
    const n = normalizedName(name);
    for (const [id, t] of Object.entries(tools)) {
      if ([id, ...t.aliases ?? []].some((x) => normalizedName(x) === n)) return id;
    }
  }
  return void 0;
}
function toolIds(h) {
  return Object.keys(h.tools ?? {});
}
function harnessHash(h) {
  return hash([h, toolIds(h)]);
}
var STANDARD_VALUES = ["CWD", "HOME", "DATE", "YEAR", "TIMEZONE", "OS", "MODEL", "PROVIDER", "CARRY"];
var BLOCK = /\n\n\$\{if (!?)([A-Z][A-Z0-9_]*)\}\n([\s\S]*?)\n\$\{end\}(?=\n\n|$)/g;
var LINE_IF = /^\$\{if (!?)([A-Z][A-Z0-9_]*)\}$/;
var SLOT = /\n\n\$\{([A-Z][A-Z0-9_]*)\}(?=\n\n|$)/g;
var TOKEN = /\$\$\{|\$\{([A-Z][A-Z0-9_]*)(:json|:keep)?\}|\$\{(?:if |end\}|else\})/g;
var ELSE = "${else}";
var holds = (not, value) => value !== "" !== (not === "!");
function elseLine(lines) {
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i] === ELSE) return i;
    if (LINE_IF.test(lines[i])) {
      const end = lines.indexOf("${end}", i + 1);
      if (end >= 0) i = end;
    }
  }
  return -1;
}
function lineBlocks(text, value) {
  const lines = text.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = LINE_IF.exec(lines[i]);
    const end = m ? lines.indexOf("${end}", i + 1) : -1;
    if (!m || end < 0) {
      out.push(lines[i]);
      continue;
    }
    const body = lines.slice(i + 1, end);
    const e = body.indexOf(ELSE);
    const [yes, no] = e < 0 ? [body, []] : [body.slice(0, e), body.slice(e + 1)];
    out.push(...holds(m[1], value(m[2])) ? yes : no);
    i = end;
  }
  return out.join("\n");
}
function fillText(text, value) {
  const blocks = text.replace(BLOCK, (_, not, name, body) => {
    const lines2 = body.split("\n");
    const e = elseLine(lines2);
    const [yes, no] = e < 0 ? [body, null] : [lines2.slice(0, e).join("\n"), lines2.slice(e + 1).join("\n")];
    const kept = holds(not, value(name)) ? yes : no;
    return kept === null ? "" : `

${kept}`;
  });
  const lines = lineBlocks(blocks, value);
  const slots = lines.replace(SLOT, (whole, name) => value(name) !== "" ? whole : "");
  return slots.replace(TOKEN, (whole, name, json) => {
    if (whole === "$${") return "${";
    if (name === void 0) throw new Error("${if \u2026}, ${else} or ${end} outside a block");
    return json === ":json" ? jsonEscaped(value(name)) : value(name);
  });
}
function namesIn(text) {
  const names = /* @__PURE__ */ new Set();
  for (const m of text.matchAll(/\$\{(?:if !?)?([A-Z][A-Z0-9_]*)(?::json|:keep)?\}/g)) {
    if (m.index > 0 && text[m.index - 1] === "$" && (m.index < 2 || text[m.index - 2] !== "$")) continue;
    names.add(m[1]);
  }
  return names;
}
function declaredNames(harness) {
  const items = Array.isArray(harness.host_values) ? harness.host_values : [];
  return items.flatMap((n) => {
    if (typeof n === "string") return [{ name: n, refresh: false }];
    if (n && typeof n === "object" && typeof n.name === "string") return [{ name: n.name, refresh: n.refresh === "request" }];
    return [];
  });
}
function knownNames(harness) {
  return /* @__PURE__ */ new Set([...STANDARD_VALUES, ...declaredNames(harness).map((d) => d.name)]);
}
function refreshNames(harness) {
  return new Set(declaredNames(harness).filter((d) => d.refresh).map((d) => d.name));
}
function isLive(harness, text) {
  const refresh = refreshNames(harness);
  return [...namesIn(text)].some((n) => refresh.has(n));
}
function liveTexts(harness) {
  const texts = [];
  if (refreshNames(harness).size === 0) return texts;
  if (typeof harness.prompt === "string" && isLive(harness, harness.prompt)) texts.push(harness.prompt);
  for (const t of Object.values(harness.tools ?? {})) {
    if (typeof t.description === "string" && isLive(harness, t.description)) texts.push(t.description);
    if (typeof t.offered === "string" && isLive(harness, t.offered)) texts.push(t.offered);
  }
  for (const hook of harness.hooks ?? []) {
    if (hook.refresh === "request" && typeof hook.with?.text === "string") texts.push(hook.with.text);
  }
  return texts;
}
function liveNames(harness) {
  const names = /* @__PURE__ */ new Set();
  for (const text of liveTexts(harness)) for (const n of namesIn(text)) names.add(n);
  return [...names].sort();
}
function fillFrom(text, values) {
  return fillText(text, (name) => {
    const v = values[name];
    if (!Object.hasOwn(values, name) || typeof v !== "string") throw new Error(`no value for \${${name}}`);
    return v;
  });
}
function valueOf(known, values) {
  return (name) => {
    if (!known.has(name)) throw new Error(`\${${name}} is neither a standard host value nor declared in host_values`);
    if (!Object.hasOwn(values, name)) throw new Error(`no value for \${${name}}`);
    const v = values[name];
    if (typeof v !== "string") throw new Error(`the value of \${${name}} is not a string`);
    return v;
  };
}
function withHasPlaceholders(w) {
  return w !== void 0 && Object.values(w).some((v) => typeof v === "string" && v.includes("${"));
}
function fillWith(harness, w, values) {
  const value = valueOf(knownNames(harness), values);
  return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, typeof v === "string" ? fillText(v, value) : v]));
}
var BUILT_INS = /* @__PURE__ */ new Set([
  "core_called_since",
  "core_last_result",
  "core_count",
  "core_deny",
  "core_context",
  "core_end",
  "core_replace",
  "core_defer"
]);
var CONTEXT_EVENTS = /* @__PURE__ */ new Set(["pre_request", "post_response", "stop", "post_tool"]);
function compiles(pattern) {
  try {
    new RegExp(pattern, "u");
    return true;
  } catch {
    return false;
  }
}
var TURN = "@turn";
var SPAWN_DESCRIPTION = "Run a child agent on a subtask. harness: the child's complete harness; it may use only tools and handlers you have. task: its first user message. Returns the child's final text.";
var SPAWN_INPUT = {
  type: "object",
  required: ["harness", "task"],
  additionalProperties: false,
  properties: { harness: { type: "object" }, task: { type: "string" } }
};
function shownTool(id, t) {
  if (id === "core_spawn") return { description: t.description ?? SPAWN_DESCRIPTION, input: SPAWN_INPUT };
  return { description: t.description ?? "", input: t.input ?? {} };
}
function readHarness(text) {
  const doc = parseDocument(text, { version: "1.2", schema: "core", uniqueKeys: true, merge: false, prettyErrors: false });
  const problem = doc.errors[0] ?? doc.warnings[0];
  if (problem) throw new Error(problem.message);
  if (doc.directives?.yaml.version !== "1.2") throw new Error("only YAML 1.2 is supported");
  return toJson(doc.toJS({ mapAsMap: true, maxAliasCount: -1 }));
}
function toJson(v) {
  if (v instanceof Map) {
    const members = [];
    for (const [k, x] of v) {
      if (typeof k !== "string") throw new Error(`mapping key ${String(k)} is not a string`);
      members.push([k, toJson(x)]);
    }
    return Object.fromEntries(members);
  }
  if (Array.isArray(v)) return v.map(toJson);
  if (v === null || typeof v === "string" || typeof v === "boolean") return v;
  if (typeof v === "number" && Number.isFinite(v)) return v;
  throw new Error(`not a JSON value: ${String(v)}`);
}
var ajv = new Ajv2020({ strict: false, allErrors: true, validateFormats: false });
var checkStructure = ajv.compile(harness_v0_7_default);
function launchErrors(where, d, tool) {
  const errors = [];
  if (d.launch !== void 0) errors.push(...harnessErrors(d.launch).map((e) => `${where}.launch: ${e}`));
  const join2 = d.join;
  if (typeof join2 === "object" && join2 !== null && "launch" in join2) {
    errors.push(...harnessErrors(join2.launch).map((e) => `${where}.join.launch: ${e}`));
  } else if (join2 === "collect" && !tool) {
    errors.push(`${where}.join: collect gives a list, not a hook decision`);
  } else if (join2 !== void 0 && tool && (typeof join2 === "object" || VOTES.includes(join2))) {
    errors.push(`${where}.join: a vote decides a hook, not a tool's result`);
  }
  return errors;
}
function harnessErrors(value) {
  try {
    canonical(value);
  } catch (e) {
    return [`no canonical form (\xA71): ${e instanceof Error ? e.message : String(e)}`];
  }
  if (!checkStructure(value)) {
    return (checkStructure.errors ?? []).map((e) => `${e.instancePath || "/"}: ${e.message ?? "invalid"}`);
  }
  const h = value;
  const tools = h.tools ?? {};
  const handlers = h.handlers ?? {};
  const errors = [];
  for (const [id, x] of Object.entries(tools)) errors.push(...launchErrors(`tools.${id}`, x, true));
  for (const [id, x] of Object.entries(handlers)) errors.push(...launchErrors(`handlers.${id}`, x, false));
  for (const [id, x] of Object.entries(handlers)) {
    if (Object.hasOwn(tools, id)) errors.push(`${id}: declared as a tool and as a handler`);
    if (x.history?.strip !== void 0 && !compiles(x.history.strip)) errors.push(`handlers.${id}.history.strip: not a valid regular expression`);
  }
  const schemas2 = [];
  for (const [id, t] of Object.entries(tools)) schemas2.push([`tools.${id}.input`, t.input], [`tools.${id}.output`, t.output]);
  for (const [id, x] of Object.entries(handlers)) schemas2.push([`handlers.${id}.input`, x.input]);
  for (const [where, schema4] of schemas2) {
    if (schema4 === void 0) continue;
    try {
      compileSchema(schema4);
    } catch (e) {
      errors.push(`${where}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  const hookIds = /* @__PURE__ */ new Set();
  const byId = new Map((h.hooks ?? []).map((x) => [x.id, x]));
  for (const hook of h.hooks ?? []) {
    if (hookIds.has(hook.id)) errors.push(`hook ${hook.id}: id is not unique`);
    hookIds.add(hook.id);
    if (!BUILT_INS.has(hook.run) && !Object.hasOwn(handlers, hook.run)) {
      errors.push(`hook ${hook.id}: ${hook.run} is not a declared handler or a built-in`);
    }
    const toolRefs = [];
    if ((hook.on === "pre_check" || hook.on === "pre_tool" || hook.on === "post_tool") && hook.match !== void 0 && hook.match !== "*") {
      toolRefs.push(...[hook.match].flat());
    }
    if (BUILT_INS.has(hook.run)) toolRefs.push(...[hook.with?.tool].flat(), ...hook.with?.since === TURN ? [] : [hook.with?.since]);
    for (const c of conditions(hook.when)) {
      if (!("changed" in c)) toolRefs.push(...[c.since ?? []].flat().filter((m) => !m.startsWith("@")));
      if ("streak" in c && c.where !== void 0) {
        if (c.where.tool !== void 0) toolRefs.push(...[c.where.tool].flat());
        if (c.where.matches !== void 0 && !compiles(c.where.matches)) {
          errors.push(`hook ${hook.id}: when: ${JSON.stringify(c.where.matches)} is not a valid regular expression`);
        }
      }
      if ("changed" in c) {
        for (const other of [hook, ...[c.of ?? []].flat().map((x) => byId.get(x))]) {
          if (other === void 0) errors.push(`hook ${hook.id}: when: of names no hook`);
          else if (typeof other.with?.[c.changed] !== "string") {
            errors.push(`hook ${hook.id}: when: changed: ${c.changed} is not a string member of hook ${other.id}'s with`);
          }
        }
      }
    }
    if (handlers[hook.run]?.history !== void 0 && Object.hasOwn(handlers, hook.run) && !CONTEXT_EVENTS.has(hook.on)) {
      errors.push(`hook ${hook.id}: ${hook.run} takes the caller's history, which ${hook.on} has no context for`);
    }
    for (const id of toolRefs) {
      if (typeof id === "string" && !Object.hasOwn(tools, id)) errors.push(`hook ${hook.id}: ${id} is not a declared tool`);
    }
  }
  const known = knownNames(h);
  for (const hook of h.hooks ?? []) {
    for (const [member, v] of Object.entries(hook.with ?? {})) {
      if (typeof v !== "string") continue;
      try {
        fillText(v, (name) => {
          if (!known.has(name)) throw new Error(`\${${name}} is neither a standard host value nor declared in host_values`);
          return "x";
        });
      } catch (e) {
        errors.push(`hook ${hook.id}: with.${member}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }
  const names = new Set(Object.keys(tools));
  for (const [id, t] of Object.entries(tools)) {
    for (const alias of t.aliases ?? []) {
      if (names.has(alias)) errors.push(`tools.${id}.aliases: ${alias} names another tool or alias`);
      names.add(alias);
    }
  }
  for (const id of h.request?.tools ?? []) if (!Object.hasOwn(tools, id)) errors.push(`request.tools: ${id} is not a declared tool`);
  if (h.request?.response_format !== void 0) {
    try {
      compileSchema(h.request.response_format.schema);
    } catch (e) {
      errors.push(`request.response_format.schema: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (h.request?.reply_check?.schema !== void 0) {
    try {
      compileSchema(h.request.reply_check.schema);
    } catch (e) {
      errors.push(`request.reply_check.schema: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  if (h.session?.history?.strip !== void 0 && !compiles(h.session.history.strip)) {
    errors.push("session.history.strip: not a valid regular expression");
  }
  const declared = /* @__PURE__ */ new Set();
  for (const v of h.host_values ?? []) {
    const name = typeof v === "string" ? v : v.name;
    if (declared.has(name)) errors.push(`host_values: ${name} is declared twice`);
    declared.add(name);
  }
  for (const [name, template] of Object.entries(h.texts ?? {})) {
    const allowed = TEXTS[name].placeholders;
    for (const [, placeholder] of template.matchAll(PLACEHOLDER)) {
      if (!allowed.includes(placeholder)) errors.push(`texts.${name}: {${placeholder}} is not one of its placeholders`);
    }
  }
  return errors;
}

// ../../engines/ts/src/render.ts
function hookWrapper(event, id, decision, text) {
  return `<hook event="${event}" id="${id}" decision="${decision}">${text.replaceAll("</hook>", "&lt;/hook>")}</hook>`;
}
function interruptWrapper(source, text) {
  return `<interrupt source="${source}">${text.replaceAll("</interrupt>", "&lt;/interrupt>")}</interrupt>`;
}
function resultText2(ok, value, toolError) {
  if (!ok) return toolError === void 0 ? canonical({ error: value }) : fill(toolError, { error: value });
  return typeof value === "string" ? value : canonical(value);
}
function argsText(call) {
  return call.args_text ?? canonical(call.args);
}
var joined = (parts) => parts.map((p) => `

${p}`).join("");
var isUserRole = (role) => role === "user" || role === "system" || role === "developer";
function append(m, text, join2) {
  if (join2 === "parts") {
    m.parts = [...m.parts ?? [m.text], text];
    m.text = m.parts.join("\n\n");
  } else if (m.parts) {
    m.parts = [...m.parts.slice(0, -1), m.parts.at(-1) + join2 + text];
    m.text = m.parts.join("\n\n");
  } else m.text += join2 + text;
}
function prepend(m, leading) {
  for (const l of [...leading].reverse()) {
    if (l.join === "parts") {
      m.parts = [...l.parts ?? [l.text], ...m.parts ?? [m.text]];
      m.text = m.parts.join("\n\n");
    } else if (m.parts) {
      m.parts = [l.text + l.join + m.parts[0], ...m.parts.slice(1)];
      m.text = m.parts.join("\n\n");
    } else m.text = l.text + l.join + m.text;
  }
}
function messagesOf(items) {
  const messages = [];
  let leading = [];
  for (const item of items) {
    let message;
    if (item.role === "tool" && "slot" in item) {
      const s = item.slot;
      const body = s.denied ?? s.replaced ?? s.result;
      if (body === void 0) continue;
      message = {
        role: "tool",
        call_id: s.call_id,
        tool: s.tool,
        text: s.modifies.map((m) => `${m}
`).join("") + body + joined(s.contexts),
        ...!s.ok && { ok: false },
        ...item.transient && { transient: item.transient }
      };
    } else {
      message = { ...item };
      if ("parts" in message && message.parts) message.parts = [...message.parts];
      if (message.role === "assistant") message.tool_calls = message.tool_calls.map((c) => ({ ...c }));
    }
    if (message.lead) {
      leading.push(message);
      continue;
    }
    if (leading.length > 0) {
      if (isUserRole(message.role) && leading.every((l) => l.role === message.role)) {
        prepend(message, leading.map((l) => ({
          text: l.text,
          ..."parts" in l && l.parts && { parts: l.parts },
          join: l.join ?? "parts"
        })));
      } else messages.push(...leading.map(({ lead: _, ...l }) => l));
      leading = [];
    }
    const last = messages.at(-1);
    if (message.join !== void 0 && last && isUserRole(message.role) && last.role === message.role) {
      append(last, message.text, message.join);
      continue;
    }
    if (message.role === "user" && last?.role === "user" && !message.kept && !message.alone && !last.alone && message.join === void 0) {
      append(last, message.text, "\n\n");
    } else messages.push(message);
  }
  messages.push(...leading.map(({ lead: _, ...l }) => l));
  return messages;
}
function replaced(items, text, keep, base) {
  const kept = keep > 0 ? (base ?? messagesOf(items)).slice(-keep).map((m) => ({ ...m, kept: true })) : [];
  return [{ role: "user", text }, ...kept];
}
var contextItem = (m) => ({
  role: m.role,
  text: m.text,
  ...m.parts && { parts: [...m.parts] },
  hooks: [...m.hooks],
  // an assistant context message has no calls (§5.4)
  ...m.role === "assistant" && { tool_calls: [] },
  ...m.lead ? { lead: true } : { alone: true }
});
function valuesOf(entries, scope) {
  const values = {};
  for (const e of entries) if (e.type === "values" && inScope(e, scope)) Object.assign(values, e.values);
  return values;
}
function live(harness, text, values) {
  if (!isLive(harness, text)) return text;
  try {
    return fillFrom(text, values);
  } catch {
    return text;
  }
}
function render(harness, entries, scope) {
  return renderParts(harness, entries, scope).request;
}
function renderParts(harness, entries, scope) {
  const toolError = harness.texts?.tool_error;
  const values = valuesOf(entries, scope);
  let system = "";
  let fromEntry = false;
  let items = [];
  let head = [];
  let pending = [];
  const groups = /* @__PURE__ */ new Map();
  const slots = /* @__PURE__ */ new Map();
  const calls = /* @__PURE__ */ new Map();
  let reply;
  let userContexts = [];
  let interruptContexts = [];
  const rewritten = /* @__PURE__ */ new Map();
  let rewrittenOnce = /* @__PURE__ */ new Map();
  let sticky = {};
  let once = {};
  const front = () => {
    const kept = head.map(contextItem);
    const leading2 = kept.filter((m) => m.lead);
    const first = messagesOf(items)[0];
    const taken2 = leading2.length > 0 && first !== void 0 && isUserRole(first.role) && leading2.every((l) => l.role === first.role);
    const own2 = taken2 ? [] : leading2.map((l) => ({ ...l, lead: false, alone: true }));
    return { messages: messagesOf([...kept.filter((m) => !m.lead), ...own2]), leading: leading2, taken: taken2 };
  };
  const listed = (list, base) => {
    const n = front().messages.length;
    const conversation2 = base ?? messagesOf(items);
    return list.flatMap((m) => {
      if ("keep" in m) return [{ ...conversation2[m.keep - n], kept: true }];
      if ("context" in m) {
        const moved = head.filter((c) => c.group === m.context);
        head = head.filter((c) => c.group !== m.context);
        return moved.map((c) => ({ ...contextItem(c), kept: true }));
      }
      const flags = {
        ...m.join !== void 0 && { join: m.join },
        ...m.lead && { lead: true },
        ...m.transient && { transient: m.transient }
      };
      if (m.role === "assistant") return [{ role: "assistant", text: m.text, tool_calls: [], ...flags }];
      return [{ role: m.role, text: m.text, alone: true, ...flags }];
    });
  };
  let answered;
  const apply = (rc, wrapper, base) => {
    if (rc.messages) items = listed(rc.messages, base);
    else items = replaced(items, rc.wrap === false ? rc.text : wrapper(), rc.keep ?? 0, base);
    if (rc.system !== void 0) {
      system = rc.system;
      fromEntry = false;
    }
  };
  const own = (e, text) => ({
    role: e.role ?? "user",
    text,
    alone: true,
    ...e.join !== void 0 && { join: e.join },
    ...e.lead === true && { lead: true },
    ...e.before === true && { before: true },
    ...e.transient !== void 0 && { transient: e.transient }
  });
  const leave = (kind) => {
    items = items.filter((it) => it.transient !== kind);
    for (const it of items) {
      if (it.role !== "assistant" || !it.transientCalls) continue;
      const gone = new Set([...it.transientCalls].filter(([, k]) => k === kind).map(([id]) => id));
      if (gone.size === 0) continue;
      it.tool_calls = it.tool_calls.filter((c) => !gone.has(c.call_id));
      for (const id of gone) it.transientCalls.delete(id);
    }
  };
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "system") {
      system = e.text;
      fromEntry = true;
      head = pending;
      pending = [];
      groups.clear();
    } else if (e.type === "user") {
      items.push(
        ...userContexts.filter((it) => it.before),
        ...userContexts.filter((it) => it.lead && !it.before),
        { role: "user", text: e.text },
        ...userContexts.filter((it) => !it.lead && !it.before)
      );
      userContexts = [];
    } else if (e.type === "history") {
      for (const m of e.messages) items.push({ ...m, alone: true });
    } else if (e.type === "resume") {
      const messages2 = e.messages.map((m) => m.role === "assistant" ? { ...m, tool_calls: m.tool_calls.map((c) => ({ ...c })) } : { ...m });
      for (const m of messages2) items.push({ ...m, alone: true });
      const last = messages2.findLastIndex((m) => m.role === "assistant");
      if (last >= 0) {
        const answered2 = new Set(messages2.slice(last + 1).filter((m) => m.role === "tool").map((m) => m.call_id));
        for (const c of messages2[last].tool_calls) {
          if (answered2.has(c.call_id)) continue;
          const slot = { call_id: c.call_id, tool: c.tool, modifies: [], contexts: [], ok: true, reply: null, finished: true };
          slots.set(c.call_id, slot);
          items.push({ role: "tool", slot });
        }
      }
    } else if (e.type === "interrupt") {
      items.push({ role: "user", text: interruptWrapper(e.source, e.text) + joined(interruptContexts) });
      interruptContexts = [];
    } else if (e.type === "assistant") {
      answered = items.some((it) => it.transient === "request") ? messagesOf(items) : void 0;
      leave("request");
      rewrittenOnce = /* @__PURE__ */ new Map();
      once = {};
      const shown = e.tool_calls.map(({ malformed: _2, ...call }) => call);
      const item = {
        // the adapter decides whether the reasoning goes back (§9)
        role: "assistant",
        text: e.text,
        tool_calls: shown,
        ...e.reasoning !== void 0 && { reasoning: e.reasoning },
        ...e.reasoning_opaque !== void 0 && { reasoning_opaque: e.reasoning_opaque }
      };
      const toolItems = [];
      for (const c of shown) {
        const slot = { call_id: c.call_id, tool: c.tool, modifies: [], contexts: [], ok: true, reply: item, finished: false };
        slots.set(c.call_id, slot);
        calls.set(c.call_id, { call: c, model: { args: c.args, ...c.args_text !== void 0 && { args_text: c.args_text } } });
        toolItems.push({ role: "tool", slot });
      }
      items.push(item, ...toolItems);
      reply = { item, tools: toolItems };
    } else if (e.type === "tool_result") {
      const slot = slots.get(e.call_id);
      if (slot) {
        slot.result = e.ok ? resultText2(true, e.result) : resultText2(false, e.error, toolError);
        slot.ok = e.ok === true;
        finished(slot);
        const transientCall = slot.reply?.transientCalls?.has(slot.call_id) ?? false;
        if (Object.hasOwn(harness.tools ?? {}, e.tool) && !transientCall) leave("until_tool");
      }
    } else if (e.type === "hook") {
      const event = e.event;
      const decision = e.decision;
      const text = decision === "modify" ? e.text ?? "args changed" : e.text;
      const wrapper = text === void 0 ? "" : e.wrap === false ? text : hookWrapper(event, e.hook, decision, text);
      if (e.request !== void 0) {
        if (e.sticky === true) sticky = { ...sticky, ...e.request };
        else once = { ...e.request };
      }
      if (event === "session_start") {
        const message = e.message;
        if (decision !== "add_context" || !message) continue;
        const hook = e.hook;
        if (message.group === void 0) {
          pending.push({ role: message.role, text, hooks: [hook], ...message.lead && { lead: true } });
        } else {
          const key2 = `${message.role}\0${message.group}`;
          const known = groups.get(key2);
          if (known) {
            known.parts.push(text);
            known.hooks.push(hook);
            known.text = known.parts.join("\n\n");
          } else {
            const m = {
              role: message.role,
              text,
              parts: [text],
              group: message.group,
              hooks: [hook],
              ...message.lead && { lead: true }
            };
            groups.set(key2, m);
            pending.push(m);
          }
        }
        continue;
      }
      if (event === "pre_check") {
        const known = calls.get(e.call_id);
        if (decision === "modify" && known) {
          const { call, model } = known;
          delete call.args_text;
          if (e.shown === "modified") {
            call.args = e.args;
            if (e.args_text !== void 0) call.args_text = e.args_text;
          } else Object.assign(call, model);
        }
        continue;
      }
      if (event === "post_response") {
        if (reply && e.render === true) {
          const { item, tools: tools2 } = reply;
          const at2 = items.indexOf(item) + 1 + tools2.length;
          const added = [];
          for (const c of e.call) {
            item.tool_calls.push({ ...c });
            const slot2 = { call_id: c.call_id, tool: c.tool, modifies: [], contexts: [], ok: true, reply: item, finished: false };
            slots.set(c.call_id, slot2);
            added.push({ role: "tool", slot: slot2 });
          }
          items.splice(at2, 0, ...added);
          reply.tools = [...tools2, ...added];
        }
        if (reply && decision === "modify") {
          const { item, tools: tools2 } = reply;
          const byId = new Map(item.tool_calls.map((c, i) => [c.call_id, { call: c, tool: tools2[i] }]));
          const start = items.indexOf(item);
          const newCalls = [];
          const newTools = [];
          const listed2 = e.calls;
          for (const m of listed2) {
            const { call, tool } = byId.get(m.call_id);
            call.tool = m.tool;
            tool.slot.tool = m.tool;
            newCalls.push(call);
            newTools.push(tool);
            if (m.transient !== void 0) {
              item.transientCalls ??= /* @__PURE__ */ new Map();
              item.transientCalls.set(m.call_id, m.transient);
              tool.transient = m.transient;
            }
          }
          item.tool_calls = newCalls;
          const kinds = new Set(listed2.map((m) => m.transient));
          if (listed2.length > 0 && kinds.size === 1 && !kinds.has(void 0) && item.text === "") item.transient = [...kinds][0];
          items.splice(start + 1, tools2.length, ...newTools);
          reply.tools = newTools;
        } else if (reply && decision === "retry") {
          const { item, tools: tools2 } = reply;
          items.splice(items.indexOf(item), 1 + tools2.length);
          const rc = e.replace_context;
          if (rc) apply(rc, () => hookWrapper(event, e.hook, "replace_context", rc.text), answered);
          if (e.keep_reply === true) {
            if (e.transient !== void 0) {
              item.transient = e.transient;
              for (const t of tools2) t.transient = e.transient;
            }
            items.push(item, ...tools2);
          }
          if (e.text !== void 0) items.push(e.wrap === false ? own(e, wrapper) : { role: "user", text: wrapper });
          reply = void 0;
        }
        continue;
      }
      const slot = typeof e.call_id === "string" ? slots.get(e.call_id) : void 0;
      if (slot) {
        if (decision === "modify") slot.modifies.push(wrapper);
        else if (decision === "deny") {
          slot.denied = wrapper;
          slot.ok = false;
          finished(slot);
        } else if (decision === "replace") slot.replaced = wrapper;
        else if (decision === "add_context") slot.contexts.push(wrapper);
      } else if (event === "user_prompt") {
        if (decision === "add_context") userContexts.push(e.wrap === false ? own(e, wrapper) : { role: "user", text: wrapper });
        if (decision === "deny") userContexts = [];
      } else if (event === "interrupt") {
        if (decision === "add_context") interruptContexts.push(wrapper);
        if (decision === "deny") interruptContexts = [];
      } else if (event === "pre_request" && decision === "replace_context") {
        apply(e, () => wrapper);
      } else if (event === "pre_request" && decision === "rewrite") {
        const target = e.transient === true ? rewrittenOnce : rewritten;
        for (const r of e.results) {
          target.set(r.call_id, r.text);
          if (e.transient !== true) rewrittenOnce.delete(r.call_id);
        }
      } else if ((event === "pre_request" || event === "stop") && (decision === "add_context" || decision === "continue")) {
        items.push(e.wrap === false ? own(e, wrapper) : { role: "user", text: wrapper });
      }
    }
  }
  function finished(slot) {
    if (slot.finished) return;
    slot.finished = true;
    const at2 = items.findIndex((it) => it.role === "tool" && "slot" in it && it.slot === slot);
    const start = slot.reply === null ? -1 : items.indexOf(slot.reply);
    if (at2 < 0 || start < 0) return;
    const [item] = items.splice(at2, 1);
    let to = start + 1;
    while (to < items.length && items[to].role === "tool" && "slot" in items[to] && items[to].slot.finished) to += 1;
    items.splice(to, 0, item);
  }
  const hooks = new Map((harness.hooks ?? []).map((h) => [h.id, h]));
  for (const m of head) {
    const texts = (m.parts ?? [m.text]).map((t, i) => {
      const hook = hooks.get(m.hooks[i]);
      return hook?.refresh === "request" && typeof hook.with?.text === "string" ? fillOr(hook.with.text, values, t) : t;
    });
    if (m.parts) {
      m.parts = texts;
      m.text = texts.join("\n\n");
    } else m.text = texts[0];
  }
  const { messages: inFront, leading, taken } = front();
  const conversation = messagesOf([...taken ? leading : [], ...items]);
  const name = (n) => harness.name_shown === "model" ? n : resolveTool(harness, n) ?? n;
  const messages = [...inFront, ...conversation].map((m) => {
    const { kept: _2, alone: __2, join: ___, lead: ____, transient: _____, transientCalls: ______, hooks: _______, before: ________, ...out } = m;
    if (out.role === "assistant") return { ...out, tool_calls: out.tool_calls.map((c) => ({ ...c, tool: name(c.tool) })) };
    if (out.role === "tool") {
      const text = rewrittenOnce.get(out.call_id) ?? rewritten.get(out.call_id) ?? out.text;
      return { ...out, tool: name(out.tool), text };
    }
    return out;
  });
  if (fromEntry && isLive(harness, harness.prompt) && system.startsWith(harness.prompt)) {
    system = live(harness, harness.prompt, values) + system.slice(harness.prompt.length);
  }
  const params = { ...harness.request ?? {}, ...sticky, ...once };
  const declared = harness.tools ?? {};
  const order = harness.tool_order === "activation" ? activationOrder(harness, entries, scope) : toolIds(harness);
  const tools = order.filter((id) => {
    const offered = declared[id].offered;
    if (offered === false || typeof offered === "string" && live(harness, offered, values) === "") return false;
    return params.tools === void 0 || params.tools.includes(id);
  }).map((id) => {
    const t = shownTool(id, declared[id]);
    return { name: id, ...t, description: live(harness, t.description, values) };
  });
  const { tools: _, reply_check: __, ...rest } = params;
  const request = { system, tools, messages, ...Object.keys(rest).length > 0 && { params: rest } };
  const front_groups = [...new Set(head.filter((m) => m.group !== void 0).map((m) => m.group))];
  return { request, head: inFront.length, groups: front_groups };
}
function offeredWith(harness, id, values) {
  const offered = harness.tools[id].offered;
  return !(offered === false || typeof offered === "string" && live(harness, offered, values) === "");
}
function activationKey(harness, id, values) {
  const offered = harness.tools[id].offered;
  return Array.from(typeof offered === "string" ? live(harness, offered, values) : "", (c) => c.codePointAt(0));
}
function compareKeys(a, b) {
  if (a.length !== b.length) return a.length - b.length;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}
function activationOrder(harness, entries, scope) {
  const ids = toolIds(harness);
  const values = {};
  let order = [];
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "values") {
      Object.assign(values, e.values);
      const now = ids.filter((t) => offeredWith(harness, t, values));
      const added = now.filter((t) => !order.includes(t)).map((t) => ({ t, key: activationKey(harness, t, values) }));
      added.sort((a, b) => compareKeys(a.key, b.key));
      order = [...order.filter((t) => now.includes(t)), ...added.map((x) => x.t)];
    } else if (e.type === "run_start" || e.type === "user" || e.type === "harness_changed") {
      order = ids.filter((t) => offeredWith(harness, t, values));
    }
  }
  return [...order, ...ids.filter((t) => !order.includes(t))];
}
function fillOr(text, values, logged) {
  try {
    return fillFrom(text, values);
  } catch {
    return logged;
  }
}
function replyCheck(harness, entries, scope) {
  let sticky = {};
  let once = {};
  for (const e of entries) {
    if (!inScope(e, scope)) continue;
    if (e.type === "assistant") once = {};
    else if (e.type === "hook" && e.request !== void 0) {
      if (e.sticky === true) sticky = { ...sticky, ...e.request };
      else once = { ...e.request };
    }
  }
  return { ...harness.request ?? {}, ...sticky, ...once }.reply_check;
}

// ../../engines/ts/src/engine.ts
var InfraFailure = class extends Error {
};
var HostEnd = class extends Error {
};
var LIMITS = ["max_steps", "max_tool_calls", "max_depth", "max_continues", "max_hook_text", "max_context_text"];
var DEFAULTS = {
  max_steps: 1e3,
  max_tool_calls: 1e3,
  max_depth: 1,
  max_continues: 3,
  max_hook_text: 4e3
};
var ALLOWED = {
  session_start: ["add_context"],
  user_prompt: ["deny", "replace", "add_context"],
  pre_request: ["replace_context", "add_context", "rewrite", "end"],
  post_response: ["modify", "retry", "end"],
  pre_check: ["modify", "reject"],
  pre_tool: ["deny", "modify", "add_context", "defer"],
  post_tool: ["replace", "add_context", "end"],
  stop: ["continue", "add_context", "end"],
  interrupt: ["deny", "add_context"]
};
var PUSH_BACK = {
  pre_tool: "deny",
  user_prompt: "deny",
  interrupt: "deny",
  stop: "continue",
  post_tool: "add_context"
};
var ENDS_CHAIN = /* @__PURE__ */ new Set(["deny", "continue", "retry", "end", "reject", "defer"]);
var LOGGED = [
  "text",
  "args",
  "shown",
  "args_text",
  "calls",
  "keep",
  "wrap",
  "message",
  "messages",
  "system",
  "keep_reply",
  "replace_context",
  "role",
  "join",
  "lead",
  "before",
  "transient",
  "request",
  "sticky",
  "results",
  "call",
  "render",
  "carry",
  "result"
];
var PLACEMENT = ["role", "join", "lead", "transient"];
var WRAPS = /* @__PURE__ */ new Set(["user_prompt", "pre_request", "stop"]);
var RESPONSE_EXTRAS = ["reasoning", "reasoning_opaque", "usage", "finish", "failure", "cached"];
var WRAPPED_RESULTS = /* @__PURE__ */ new Set(["pre_tool deny", "post_tool replace"]);
var Ended = class extends Error {
  constructor(reason) {
    super(reason);
    this.reason = reason;
  }
};
async function run(harness, host) {
  const log = new Log(host.entry ? (e) => host.entry(e) : void 0);
  await new Run(harness, host, log, TOP, topLimits(harness), { step: 0 }, void 0, []).run(null);
  return log;
}
function topLimits(harness) {
  const limits = Object.fromEntries(LIMITS.map((n) => [n, harness.limits?.[n] ?? DEFAULTS[n]]));
  limits.max_context_text = harness.limits?.max_context_text ?? limits.max_hook_text;
  return limits;
}
var SOURCE = /^[a-zA-Z0-9_-]{1,64}$/;
var ENGINE_ID = /^c[0-9]+-[0-9]+$/;
var Run = class _Run {
  constructor(harness, host, log, scope, limits, counter, parent, inherited) {
    this.harness = harness;
    this.host = host;
    this.log = log;
    this.scope = scope;
    this.limits = limits;
    this.counter = counter;
    this.parent = parent;
    this.inherited = inherited;
    if (parent) this.carry = parent.carry;
    this.compile();
  }
  /** Requests and tool calls of this run and its children (§8, §10). */
  stepsUsed = 0;
  toolCallsUsed = 0;
  lastText = "";
  /** The step at which this run's latest user message was admitted (§5.3). */
  turn = 0;
  schemas = /* @__PURE__ */ new Map();
  /** Detached results to deliver as the next user messages (§13.2), in the order they finished. */
  held = [];
  /** The current reply as logged and modified, for `post_tool` hooks (§5.3). */
  reply;
  /** Each hook's latest firing (§5.5 `changed`): its seq and filled `with`. */
  fired = /* @__PURE__ */ new Map();
  /** The reply's calls beyond their tool's `max_per_reply` (§8). */
  over = /* @__PURE__ */ new Set();
  /** Compiled response formats' schemas, by canonical form (§5.3). */
  formats = /* @__PURE__ */ new Map();
  /** The session the top-level run belongs to (§13.3). */
  session = null;
  /** `${CARRY}`: what the session's previous run handed on (§13.3); a child's is its parent's. */
  carry = "";
  /** The latest `carry` of this run's `stop` hooks, for its `run_end` (§13.3). */
  carried;
  /** The `result` of the `end` that ended the run, for its `run_end` (§13.1). */
  ended;
  /** The reply's deferred calls (§8), in the order the reply's calls run. */
  deferred = [];
  compile() {
    this.schemas = /* @__PURE__ */ new Map();
    for (const [id, t] of Object.entries(this.harness.tools ?? {})) {
      if (id === "core_spawn") this.schemas.set("tools.core_spawn.input", compileSchema(SPAWN_INPUT));
      if (t.input) this.schemas.set(`tools.${id}.input`, compileSchema(t.input));
      if (t.output) this.schemas.set(`tools.${id}.output`, compileSchema(t.output));
    }
    for (const [id, h] of Object.entries(this.harness.handlers ?? {})) {
      if (h.input) this.schemas.set(`handlers.${id}.input`, compileSchema(h.input));
    }
  }
  get step() {
    return this.counter.step;
  }
  /** A call's argument text in this run's harness's form (§9.4), compact or indented. */
  argumentText(call, indented = false) {
    let form = this.harness.argument_text ?? "model_order";
    let ascii = true;
    if (typeof form === "object") ({ form, ascii } = form);
    const raw = call.raw === "" ? void 0 : call.raw;
    if (form === "sorted_ascii") return sortedAsciiText(raw ?? argumentText(call.args), indented);
    if (form === "python_dumps") return pythonDumpsText(raw ?? argumentText(call.args), indented, ascii);
    if (form === "as_sent" && !indented && call.raw !== void 0) return call.raw;
    return argumentText(call.args, indented);
  }
  /** The argument text of arguments a `pre_check` hook modified (§5.4, §9.4): the hook's `args_text`, else the
   * arguments written as for a call without `raw`. */
  modifiedText(args, given, indented = false) {
    if (given === void 0) return this.argumentText({ args }, indented);
    return indented ? this.argumentText({ args, raw: given }, true) : given;
  }
  /** One of the engine's texts (§8.2): the harness's wording, else the default. */
  text(name, values) {
    return fill(this.harness.texts?.[name] ?? TEXTS[name].default, values);
  }
  /** The name a call shows (§8.3): the model's, or with `name_shown: resolved` the tool it resolves to. */
  shownName(name) {
    if (this.harness.name_shown === "model") return name;
    return resolveTool(this.harness, name) ?? name;
  }
  /** The view of this run (§5.3), its calls under the tools they resolve to (§8.3). */
  view() {
    return view(this.log.entries, this.scope, (name) => resolveTool(this.harness, name) ?? name);
  }
  get hooks() {
    return [...this.inherited, ...(this.harness.hooks ?? []).map((hook) => ({ hook, owner: this }))];
  }
  append(type, members) {
    return this.log.append(this.scope, type, members);
  }
  /** Run to the end. A child's only user message is its task; the top level asks the host. */
  async run(task) {
    const start = { harness_hash: await harnessHash(this.harness), depth: this.scope.depth };
    let failed = false;
    if (!this.parent) {
      try {
        this.session = checkSession(this.host.session?.() ?? null);
      } catch (e) {
        if (!(e instanceof InfraFailure)) throw e;
        failed = true;
      }
      if (this.session !== null) {
        this.carry = this.session.carry ?? "";
        start.session = { id: this.session.id, position: this.session.position, ...this.carry !== "" && { carry: this.carry } };
      }
    }
    this.append("run_start", start);
    let reason;
    try {
      if (failed) throw new InfraFailure("malformed session");
      if (!this.parent) this.refresh(true);
      await this.start();
      const resume = this.session?.resume;
      if (resume !== void 0) this.resume(resume);
      else if (!this.parent) this.history();
      if (resume !== void 0 || !this.parent && this.harness.start === "request") await this.takeTurn();
      let pending = task;
      for (; ; ) {
        let text;
        let from;
        if (this.parent) text = pending;
        else {
          this.takeDetached(this.host.detached?.(this.step) ?? []);
          if (this.held.length === 0) {
            text = await this.host.user();
            if (text === null) this.takeDetached(await this.host.waitDetached?.() ?? []);
          }
          if (this.held.length > 0 && (text === null || text === void 0)) {
            const next = this.held.shift();
            text = next.text;
            from = next.id;
          }
        }
        pending = null;
        if (text === null) throw new Ended("stop");
        if (typeof text !== "string" || !isJson(text)) throw new InfraFailure("malformed user message");
        const decisions = await this.chain("user_prompt", { message: text });
        if (decisions.some((d) => d.decision === "deny")) continue;
        const replaced2 = decisions.filter((d) => d.decision === "replace").at(-1)?.text;
        this.append("user", { text: replaced2 ?? text, ...from !== void 0 && { detached: from } });
        this.turn = this.step;
        await this.takeTurn();
      }
    } catch (e) {
      if (e instanceof Ended) reason = e.reason;
      else if (e instanceof InfraFailure) reason = "infra_failure";
      else if (e instanceof HostEnd) reason = "host_end";
      else throw e;
    }
    const end = { reason };
    if (reason === "deferred") end.deferred = [...this.deferred];
    if (this.carried !== void 0) end.carry = this.carried;
    if (reason === "harness_end" && this.ended !== void 0) end.result = this.ended.result;
    this.append("run_end", end);
    return reason;
  }
  /** A run that resumes a deferring run's conversation (§13.3): the `resume` entry, then each deferred call's answer
   * as its `tool_result`, in the order of the calls; no hooks run for them, and they are no calls of this run. */
  resume(resume) {
    const { conversation, answers } = resume;
    const last = conversation.findLastIndex((m) => m.role === "assistant");
    const answered = new Set(conversation.slice(last + 1).filter((m) => m.role === "tool").map((m) => m.call_id));
    const calls = last >= 0 ? conversation[last].tool_calls ?? [] : [];
    const open = calls.filter((c) => !answered.has(c.call_id));
    const byId = new Map(answers.map((a) => [a.call_id, a]));
    if (open.length === 0 || byId.size !== answers.length || byId.size !== open.length || !open.every((c) => byId.has(c.call_id))) {
      throw new InfraFailure("the resume's answers don't answer the deferred calls");
    }
    this.append("resume", { messages: conversation });
    for (const c of open) {
      const a = byId.get(c.call_id);
      const id = resolveTool(this.harness, c.tool);
      let answer;
      if ("expired" in a) answer = { ok: false, error: this.text("deferred_expired", { tool: this.shownName(c.tool) }) };
      else if (a.ok) answer = checkAnswer({ ok: true, result: a.result }, id === void 0 ? void 0 : this.schemas.get(`tools.${id}.output`));
      else answer = { ok: false, error: a.text };
      this.result(c, id ?? c.tool, answer);
    }
  }
  /** A run's first messages: the session's earlier runs as the file's `session.history` selects them (§13.3), then a
   * launched run's caller's history its binding hands over (§13.1); logged once, after the `system` entry, when there
   * are any. */
  history() {
    const decl = this.harness.session?.history;
    const earlier = decl !== void 0 && this.session !== null ? sessionHistory(this.session.runs ?? [], decl) : [];
    const given = this.host.history?.();
    if (given !== void 0 && given !== null && (!Array.isArray(given) || !isJson(given) || !given.every(isMessage))) throw new InfraFailure("malformed history");
    const messages = [...earlier, ...given ?? []];
    if (messages.length > 0) this.append("history", { messages });
  }
  /** Run the `session_start` hooks and log the assembled system prompt (§9.1). */
  async start() {
    const contexts = await this.chain("session_start", {});
    const system = this.harness.prompt + contexts.filter((d) => d.message === void 0).map((d) => `

${hookWrapper("session_start", d.hook.id, d.decision, d.text)}`).join("");
    this.append("system", { text: system });
  }
  /** The top-level step boundary (§8 step 3.1): a replacement harness, then queued interrupts. */
  async boundary() {
    const next = this.host.harness?.(this.step);
    if (next !== void 0 && next !== null) {
      if (harnessErrors(next).length > 0) throw new InfraFailure("the host's replacement harness is not valid");
      this.harness = next;
      this.limits = topLimits(this.harness);
      this.compile();
      this.append("harness_changed", { harness_hash: await harnessHash(this.harness) });
      this.refresh(true);
      await this.start();
      if (this.stepsUsed >= this.limits.max_steps) throw new Ended("limit");
    }
    for (const interrupt of this.host.interrupts(this.step)) {
      if (!isObject4(interrupt) || typeof interrupt.source !== "string" || !SOURCE.test(interrupt.source) || typeof interrupt.text !== "string" || !isJson(interrupt.text)) {
        throw new InfraFailure("malformed interrupt");
      }
      const { source, text } = interrupt;
      const decisions = await this.chain("interrupt", { interrupt: { source, text } });
      if (decisions.some((d) => d.decision === "deny")) continue;
      this.append("interrupt", { source, text, step: this.step });
    }
    this.takeDetached(this.host.detached?.(this.step) ?? []);
  }
  /** Results of detached runs (§13.2): a `pending` one is logged now (and in the view from then on), a `next_turn`
   * one waits for the next user message. Anything else than `{id, text}` of a detached tool or handler of this
   * harness is an infrastructure failure. */
  takeDetached(results) {
    if (!Array.isArray(results)) throw new InfraFailure("malformed detached results");
    for (const r of results) {
      const id = isObject4(r) ? r.id : void 0;
      const declared = typeof id === "string" ? Object.hasOwn(this.harness.tools ?? {}, id) ? this.harness.tools[id] : this.harness.handlers?.[id] : void 0;
      if (!isObject4(r) || Object.keys(r).length !== 2 || typeof r.text !== "string" || !isJson(r.text) || !declared || declared.detach !== true) throw new InfraFailure("malformed detached result");
      if (declared.deliver === "pending") this.append("detached", { id, text: r.text, step: this.step });
      else this.held.push({ id, text: r.text });
    }
  }
  /** The values of the refreshed names (§2.1): at the start, every name the live texts use; before each request,
   * the refreshed ones whose values changed, each logged in a `values` entry. */
  refresh(start) {
    const names = start ? liveNames(this.harness) : [...refreshNames(this.harness)].sort();
    if (names.length === 0) return;
    const now = this.host.hostValues?.() ?? {};
    const known = valuesOf(this.log.entries, this.scope);
    const changed = {};
    for (const name of names) {
      const v = now[name];
      if (!Object.hasOwn(now, name) || typeof v !== "string" || !isJson(v)) throw new InfraFailure(`no value for \${${name}}`);
      if (known[name] !== v) changed[name] = v;
    }
    if (Object.keys(changed).length > 0) this.append("values", { values: changed });
  }
  async takeTurn() {
    let continued = 0;
    for (; ; ) {
      if (this.stepsUsed >= this.limits.max_steps) throw new Ended("limit");
      if (!this.parent) {
        await this.boundary();
        this.refresh(false);
      }
      const pre = await this.chain("pre_request", {});
      if (pre.some((d) => d.decision === "end")) throw new Ended("harness_end");
      const { request, head, groups } = renderParts(this.harness, this.log.entries, this.scope);
      const check2 = replyCheck(this.harness, this.log.entries, this.scope);
      const response = checkResponse(await this.host.model(request));
      const responseFormat = request.params?.response_format;
      this.counter.step += 1;
      for (let r = this; r; r = r.parent) r.stepsUsed += 1;
      for (const text of response.attempts ?? []) this.append("attempt", { step: this.step, text });
      const given = response.tool_calls ?? [];
      const calls = this.loggedCalls(given);
      this.lastText = response.text ?? "";
      const extras = {};
      for (const k of RESPONSE_EXTRAS) if (response[k] !== void 0) extras[k] = response[k];
      this.append("assistant", { step: this.step, text: this.lastText, tool_calls: calls, ...extras });
      const { usage: _, ...replyExtras } = extras;
      const reply = {
        text: this.lastText,
        tool_calls: calls.map((c, i) => {
          const raw = given[i].raw;
          return raw === void 0 ? c : { ...c, raw };
        }),
        ...replyExtras
      };
      if (check2 !== void 0 && response.failure === void 0) {
        const schema4 = check2.schema ?? responseFormat?.schema;
        Object.assign(reply, this.readOutput(schema4, this.lastText, check2.lenient ?? false));
      } else if (responseFormat !== void 0 && response.failure === void 0) {
        Object.assign(reply, this.readOutput(responseFormat.schema, this.lastText));
      }
      const decisions = await this.chain("post_response", { reply, context: request.messages, head, groups });
      if (decisions.some((d) => d.decision === "end")) throw new Ended("harness_end");
      if (decisions.some((d) => d.decision === "retry")) continue;
      if (response.failure !== void 0) throw new InfraFailure("the model response failed and no post_response hook answered it");
      let pairs2 = calls.map((c, i) => [c, given[i]]);
      const modified = decisions.filter((d) => d.decision === "modify").at(-1)?.calls;
      this.reply = reply;
      if (modified) {
        const byId = new Map(pairs2.map((p) => [p[0].call_id, p]));
        pairs2 = modified.map((m) => {
          const [c, r] = byId.get(m.call_id);
          return [{ ...c, tool: m.tool }, r];
        });
        const originals = new Map(reply.tool_calls.map((c) => [c.call_id, c]));
        this.reply = { ...reply, tool_calls: modified.map((m) => ({ ...originals.get(m.call_id), tool: m.tool })) };
      }
      this.over = this.overLimit(pairs2.map((p) => p[0]));
      if (this.harness.tool_concurrency === "parallel") await this.parallel(pairs2);
      else for (const [call, r] of pairs2) await this.toolCall(call, r);
      if (this.deferred.length > 0) {
        const order = pairs2.map((p) => p[0].call_id);
        this.deferred.sort((a, b) => order.indexOf(a) - order.indexOf(b));
        throw new Ended("deferred");
      }
      if (pairs2.length > 0) continue;
      if (continued < this.limits.max_continues) {
        const decisions2 = await this.chain("stop", { message: this.lastText, continued });
        if (decisions2.some((d) => d.decision === "end")) throw new Ended("harness_end");
        if (decisions2.some((d) => d.decision === "continue")) {
          continued += 1;
          continue;
        }
      }
      return;
    }
  }
  /** The engine's reading of a structured reply (§5.3, §14): `output`, the text read as JSON (with a lenient check,
   * after its repairs, and `output_text`, the value written back) when it is valid against the schema, else
   * `invalid_output: true`. */
  readOutput(schema4, text, lenient = false) {
    const raw = lenient === false ? text : lenientRead(text, lenient === true ? REPAIRS : lenient);
    let value;
    try {
      if (raw === null) return { invalid_output: true };
      value = JSON.parse(raw);
    } catch {
      return { invalid_output: true };
    }
    if (schema4 !== void 0) {
      const key2 = canonical(schema4);
      if (!this.formats.has(key2)) this.formats.set(key2, compileSchema(schema4));
      if (!this.formats.get(key2)(value)) return { invalid_output: true };
    }
    return { output: value, ...lenient !== false && { output_text: pythonDumpsText(raw) } };
  }
  /** The calls of a reply beyond their tool's `max_per_reply` (§3.2, §8): each tool's later calls, in run order. */
  overLimit(calls) {
    const seen = /* @__PURE__ */ new Map();
    const over = /* @__PURE__ */ new Set();
    for (const call of calls) {
      const id = resolveTool(this.harness, call.tool);
      const max = id === void 0 ? void 0 : this.harness.tools?.[id]?.max_per_reply;
      if (max === void 0) continue;
      seen.set(id, (seen.get(id) ?? 0) + 1);
      if (seen.get(id) > max) over.add(call.call_id);
    }
    return over;
  }
  /** The response's calls as the log holds them (§7): ids, argument texts, malformed texts. */
  loggedCalls(calls) {
    const seq2 = this.log.entries.length + 1;
    const used = /* @__PURE__ */ new Set();
    for (const e of this.log.entries) {
      if (e.type === "assistant") for (const c of e.tool_calls) used.add(c.call_id);
    }
    return calls.map((c, i) => {
      const given = c.call_id;
      const id = given && !used.has(given) && !ENGINE_ID.test(given) ? given : callId(seq2, i);
      used.add(id);
      if ("malformed" in c) {
        const shown = this.harness.argument_text === "as_sent" ? { args_text: c.malformed } : {};
        return { call_id: id, tool: c.tool, args: {}, malformed: c.malformed, ...shown };
      }
      const text = this.argumentText(c);
      return { call_id: id, tool: c.tool, args: c.args, ...text !== canonical(c.args) && { args_text: text } };
    });
  }
  async toolCall(call, response) {
    const ready = await this.prepare(call, response);
    if (ready === null) return;
    if (ready.spawn !== void 0) {
      if (ready.spawn !== null) await this.finish(ready, ready.spawn);
      return;
    }
    const answer = this.harness.tools[ready.id].launch !== void 0 ? await this.toolLaunch(ready.id, ready.args) : await this.host.call(ready.id, ready.args, { call_id: ready.call.call_id });
    await this.answered(ready, answer);
  }
  /** A call's binding answered: deferred (§3.3), or its result checked, logged and its `post_tool` hooks run. */
  async answered(p, answer) {
    if (isObject4(answer) && Object.keys(answer).length === 1 && answer.deferred === true) {
      if (this.parent) throw new InfraFailure("a binding deferred a call of a child run");
      this.deferred.push(p.call.call_id);
      return;
    }
    await this.finish(p, checkAnswer(answer, this.schemas.get(`tools.${p.id}.output`)));
  }
  /** A tool bound to launched runs (§13.1): the run's answer, a fan-out's list (`collect`), or its judge's answer as
   * the result. */
  async toolLaunch(id, args, answers) {
    const decl = this.harness.tools[id];
    answers ??= await this.launched(id, this.launchRequest(id, decl, args));
    if (isObject4(decl.join) && "launch" in decl.join) {
      answers = await this.launched(id, { id, harness: decl.join.launch, tasks: [canonical(answers)] });
    }
    return { ok: true, result: decl.join === "collect" ? answers : answers[0] };
  }
  /** What the host launches for a tool or handler with `launch` (§13.1): a task for the input or for each item of the
   * list at `each`, and the caller's history for a handler that takes it. */
  launchRequest(id, decl, input, context) {
    let items;
    if (decl.each !== void 0) {
      const v = at(input, decl.each);
      if (!Array.isArray(v)) throw new InfraFailure(`${id}: each does not give a list`);
      items = v;
    } else items = [input];
    const tasks = items.map((item) => {
      const v = decl.task !== void 0 ? at(item, decl.task) : item;
      if (v === void 0) throw new InfraFailure(`${id}: the task's path leads nowhere`);
      return typeof v === "string" ? v : canonical(v);
    });
    const request = { id, harness: decl.launch, tasks };
    const history = decl.history;
    if (history !== void 0) {
      if (!Array.isArray(context)) throw new InfraFailure(`${id}: no context for the history`);
      request.history = selectHistory(context, history);
    }
    if (decl.max_concurrent !== void 0) request.max_concurrent = decl.max_concurrent;
    return request;
  }
  /** The host's answers to a launch request: one JSON value per task, in task order (§13.1). */
  async launched(id, request) {
    if (request.tasks.length === 0) return [];
    if (!this.host.launch) throw new InfraFailure(`${id}: the host launches no runs`);
    const answers = await this.host.launch(request);
    if (!Array.isArray(answers) || answers.length !== request.tasks.length || !isJson(answers)) {
      throw new InfraFailure(`${id}: malformed launch answers`);
    }
    return answers;
  }
  /** A handler's answer (§3.3): its binding's, or for a handler with `launch` the decision its runs give (§13.1): a
   * run's answer that is an object with `decision` is that decision, any other answer `allow`; a vote holds or gives
   * the first answer in item order that isn't `allow`; a judge's answer is the decision. */
  async handlerAnswer(hid, input) {
    const decl = this.harness.handlers?.[hid];
    if (decl === void 0 || decl.launch === void 0) return this.host.call(hid, input);
    const answers = await this.launched(hid, this.launchRequest(hid, decl, input, input.context));
    const asDecision = (a) => isObject4(a) && "decision" in a ? a : { decision: "allow" };
    const join2 = decl.join;
    if (isObject4(join2) && "launch" in join2) {
      const judged = await this.launched(hid, { id: hid, harness: join2.launch, tasks: [canonical(answers)] });
      return { ok: true, result: asDecision(judged[0]) };
    }
    const decisions = answers.map(asDecision);
    if (join2 === void 0) return { ok: true, result: decisions[0] };
    const allows = decisions.filter((a) => a.decision === "allow").length;
    const n = decisions.length;
    const holds2 = n === 0 || join2 === "all_allow" && allows === n || join2 === "any_allow" && allows > 0 || join2 === "majority" && 2 * allows > n || isObject4(join2) && "quorum" in join2 && allows >= Math.min(join2.quorum, n);
    if (holds2) return { ok: true, result: { decision: "allow" } };
    return { ok: true, result: decisions.find((a) => a.decision !== "allow") };
  }
  /** A reply's calls run together (`tool_concurrency: parallel`, §8): each call up to its execution in order, then the
   * bindings together, their results logged in the order they finished, each followed by its `post_tool` hooks. */
  async parallel(pairs2) {
    const ready = [];
    for (const [call, r] of pairs2) {
      const p = await this.prepare(call, r);
      if (p === null) continue;
      if (p.spawn !== void 0) {
        if (p.spawn !== null) await this.finish(p, p.spawn);
        continue;
      }
      ready.push(p);
    }
    if (ready.length === 0) return;
    const tools = this.harness.tools;
    const inputs = [];
    const callIds = [];
    for (const p of [...ready]) {
      if (tools[p.id].launch === void 0) {
        inputs.push({ id: p.id, input: p.args });
        callIds.push(p.call.call_id);
        continue;
      }
      const request = this.launchRequest(p.id, tools[p.id], p.args);
      if (request.tasks.length === 0) {
        ready.splice(ready.indexOf(p), 1);
        await this.answered(p, await this.toolLaunch(p.id, p.args, []));
        continue;
      }
      inputs.push({ id: p.id, launch: request });
      callIds.push(p.call.call_id);
    }
    if (ready.length === 0) return;
    let answers;
    if (this.host.callParallel) answers = await this.host.callParallel(inputs);
    else {
      answers = [];
      for (const [index, c] of inputs.entries()) {
        answers.push({
          index,
          answer: "launch" in c ? await this.launched(c.id, c.launch) : await this.host.call(c.id, c.input, { call_id: callIds[index] })
        });
      }
    }
    const seen = /* @__PURE__ */ new Set();
    if (!Array.isArray(answers) || answers.length !== ready.length) throw new InfraFailure("malformed parallel answers");
    for (const a of answers) {
      if (!isObject4(a) || !Number.isInteger(a.index) || a.index < 0 || a.index >= ready.length || seen.has(a.index)) {
        throw new InfraFailure("malformed parallel answers");
      }
      seen.add(a.index);
      const p = ready[a.index];
      const c = inputs[a.index];
      let answer = a.answer;
      if ("launch" in c) {
        if (!Array.isArray(answer) || answer.length !== c.launch.tasks.length || !isJson(answer)) {
          throw new InfraFailure(`${p.id}: malformed launch answers`);
        }
        answer = await this.toolLaunch(p.id, p.args, answer);
      }
      await this.answered(p, answer);
    }
  }
  /** A call up to its execution (§8 step 5): the limit, the tool it resolves to, `pre_check`, the argument check,
   * `pre_tool`. Null when the call is over (its result or deny is logged); a `core_spawn` call has run. */
  async prepare(call, response) {
    if (this.toolCallsUsed >= this.limits.max_tool_calls) throw new Ended("limit");
    for (let r = this; r; r = r.parent) r.toolCallsUsed += 1;
    const name = this.shownName(call.tool);
    let shown = () => ({
      tool: name,
      args: argsText(call),
      args_indented: this.argumentText("malformed" in response ? call : response, true)
    });
    const id = resolveTool(this.harness, call.tool);
    if (id === void 0) {
      const values = { ...shown(), host: this.hostText("unknown_tool", call.tool, argsText(call)) };
      this.result(call, call.tool, { ok: false, error: this.text("unknown_tool", values) });
      return null;
    }
    if (this.over.has(call.call_id)) {
      const values = { tool: name, max: canonical(this.harness.tools[id].max_per_reply) };
      this.result(call, id, { ok: false, error: this.text("over_reply_limit", values) });
      return null;
    }
    const raw = "raw" in response ? response.raw : void 0;
    const before = {
      tool: id,
      args: call.args,
      ...raw !== void 0 && { raw },
      ...call.malformed !== void 0 && { malformed: call.malformed }
    };
    const checks = await this.chain("pre_check", { call: before }, call, id);
    const rejected = checks.find((d) => d.decision === "reject");
    if (rejected) {
      this.result(call, id, { ok: false, error: rejected.text });
      return null;
    }
    const repair = checks.filter((d) => d.decision === "modify").at(-1);
    let args = repair ? repair.args : call.args;
    if (repair) {
      const values = { tool: name, args: this.modifiedText(args, repair.given), args_indented: this.modifiedText(args, repair.given, true) };
      shown = () => values;
    } else if (call.malformed !== void 0) {
      const parseError = "parse_error" in response && response.parse_error || "";
      this.result(call, id, { ok: false, error: this.text("malformed_arguments", { tool: name, text: call.malformed, parse_error: parseError }) });
      return null;
    }
    const level = id === "core_spawn" ? "schema" : this.harness.tools[id].check_arguments ?? this.harness.check_arguments ?? "schema";
    const schema4 = id === "core_spawn" ? SPAWN_INPUT : this.harness.tools[id].input;
    const fails = level === "schema" ? !this.schemas.get(`tools.${id}.input`)(args) : level === "required" ? requiredReasons(schema4, args).length > 0 : false;
    if (fails) {
      const own = this.host.reasons?.(id, args);
      if (own !== void 0 && own !== null && (typeof own !== "string" || !isJson(own))) throw new InfraFailure("malformed reasons from the host");
      const reasons = own ?? (level === "schema" ? argumentReasons(schema4, args) : requiredReasons(schema4, args).join("; "));
      this.result(call, id, { ok: false, error: this.text("invalid_arguments", { ...shown(), reasons }) });
      return null;
    }
    const pre = await this.chain("pre_tool", { call: { tool: id, args } }, call, id);
    if (pre.some((d) => d.decision === "deny")) return null;
    if (pre.some((d) => d.decision === "defer")) {
      this.deferred.push(call.call_id);
      return null;
    }
    args = pre.filter((d) => d.decision === "modify").at(-1)?.args ?? args;
    if (id === "core_spawn") {
      const spawn = await this.spawn(call, args);
      return spawn === null ? null : { call, id, args, spawn };
    }
    return { call, id, args };
  }
  /** A call's answer logged, then its `post_tool` hooks (§8 step 5). */
  async finish(p, answer) {
    this.result(p.call, p.id, answer);
    const post = await this.chain("post_tool", { call: { tool: p.id, args: p.args }, result: answer }, p.call, p.id);
    if (post.some((d) => d.decision === "end")) throw new Ended("harness_end");
  }
  /** The host's part of an engine text (§8.2): a string, or "" when the host has none. */
  hostText(name, tool, args) {
    const own = this.host.hostText?.(name, tool, args);
    if (own === void 0 || own === null) return "";
    if (typeof own !== "string" || !isJson(own)) throw new InfraFailure("malformed host text");
    return own;
  }
  result(call, tool, answer) {
    this.append("tool_result", { call_id: call.call_id, tool, ...answer });
  }
  /** `core_spawn` (§10): the narrowing check, then the child run. Null if the check denied it. */
  async spawn(call, args) {
    const child = args.harness;
    const denial = this.narrowing(child);
    if (denial !== null) {
      const text = excerpt(denial, this.limits.max_hook_text);
      this.append("hook", { hook: "core_spawn", event: "pre_tool", decision: "deny", text, call_id: call.call_id });
      return null;
    }
    const limits = Object.fromEntries(LIMITS.map((n) => [n, child.limits?.[n] ?? this.allowance(n)]));
    const scope = { depth: this.scope.depth + 1, parent_call: call.call_id };
    const run2 = new _Run(child, this.host, this.log, scope, limits, this.counter, this, this.hooks);
    const reason = await run2.run(args.task);
    if (reason === "infra_failure") throw new InfraFailure("the child run failed");
    if (reason === "host_end") throw new HostEnd("the host ended the run in a child");
    return { ok: true, result: { text: run2.lastText, steps: run2.stepsUsed, tool_calls: run2.toolCallsUsed } };
  }
  /** How much of a limit a child may have: what is left of a budget, else the limit itself. */
  allowance(name) {
    if (name === "max_steps") return this.limits.max_steps - this.stepsUsed;
    if (name === "max_tool_calls") return this.limits.max_tool_calls - this.toolCallsUsed;
    return this.limits[name];
  }
  /** The first failed narrowing check's text (§10), or null if the child may run. */
  narrowing(child) {
    if (harnessErrors(child).length > 0) return "child harness is not valid";
    const tools = this.harness.tools ?? {};
    const childTools = child.tools ?? {};
    for (const id of Object.keys(childTools).sort()) {
      if (!Object.hasOwn(tools, id)) return `child tool ${id} is not a parent tool`;
      if (canonical(childTools[id].input ?? null) !== canonical(tools[id].input ?? null)) {
        return `child tool ${id} has a different input schema`;
      }
    }
    for (const id of Object.keys(child.handlers ?? {}).sort()) {
      if (!Object.hasOwn(this.harness.handlers ?? {}, id)) return `child handler ${id} is not a parent handler`;
    }
    for (const name of LIMITS) {
      const declared = child.limits?.[name];
      if (declared !== void 0 && declared > this.allowance(name)) {
        return `child limit ${name} exceeds the parent's ${canonical(this.allowance(name))}`;
      }
    }
    if (Object.hasOwn(childTools, "core_spawn") && !(this.scope.depth + 1 < this.limits.max_depth)) {
      return `child at depth ${this.scope.depth + 1} may not spawn`;
    }
    return null;
  }
  /** Run the hooks of an event in order (§5.2), log each decision, and return the ones that act. */
  async chain(event, members, call, tool) {
    const acting = [];
    let current = members.call;
    let replaced2;
    let message = members.message;
    let reply = members.reply;
    const key2 = tool ?? call?.tool ?? members.interrupt?.source;
    for (const { hook, owner } of this.hooks) {
      if (hook.on !== event || !matches(hook.match, key2)) continue;
      const when = conditions(hook.when);
      if (when.length > 0 && !this.holds(when.filter((c) => stage(c) === 0), hook, event, call, current, reply)) continue;
      let w = hook.with ?? {};
      if (withHasPlaceholders(hook.with)) {
        try {
          w = fillWith(owner.harness, w, { ...this.host.hostValues?.() ?? {}, CARRY: this.carry });
        } catch (e) {
          throw new InfraFailure(`hook ${hook.id}: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      if (!when.filter((c) => stage(c) === 3).every((c) => this.changed(c, hook, w))) continue;
      const input = {
        event,
        hook: hook.id,
        with: w,
        step: this.step,
        turn: this.turn,
        view: this.view()
      };
      if (current) input.call = current;
      if (members.result) input.result = members.result;
      if (replaced2 !== void 0) input.replaced = replaced2;
      if (message !== void 0) input.message = message;
      if (members.interrupt) input.interrupt = { ...members.interrupt };
      if (members.continued !== void 0) input.continued = members.continued;
      if (reply) input.reply = reply;
      if (event === "post_tool" && this.reply) input.reply = this.reply;
      let head = members.head ?? 0;
      let groups = members.groups ?? [];
      if (event === "pre_request" || event === "stop" || event === "post_tool") {
        const parts = renderParts(this.harness, this.log.entries, this.scope);
        input.context = parts.request.messages;
        head = parts.head;
        groups = parts.groups;
        if (event === "pre_request") {
          input.system = parts.request.system;
          input.tools = parts.request.tools;
        }
      }
      if (event === "post_response") input.context = members.context;
      if (event === "pre_request" || event === "stop" || event === "post_response") {
        const usage = this.log.entries.findLast((e) => e.type === "assistant" && inScope(e, this.scope))?.usage;
        if (usage !== void 0) input.usage = usage;
      }
      if (when.length > 0 || hook.cut !== void 0) {
        const conversation = input.context !== void 0 ? input.context.length - head : 0;
        if (!when.filter((c) => stage(c) === 1).every((c) => inRange(conversation, c))) continue;
        const counted = needsTokens(hook) ? this.countTokens(input, conversation, hook.cut?.tokens !== void 0) : void 0;
        if (!when.filter((c) => stage(c) === 2).every((c) => tokensInRange(counted, c))) continue;
        if (counted !== void 0) input.tokens = counted.tokens;
        if (hook.cut !== void 0) input.cut = cutPoint(hook.cut, input.context, head, counted?.messages);
      }
      const ids = event === "post_response" ? members.reply.tool_calls.map((c) => c.call_id) : void 0;
      const d = await this.decide(hook, owner, event, input, w, head, groups, current?.tool, ids);
      const where = call ? { call_id: call.call_id } : {};
      if (d === null) {
        this.append("hook", { hook: hook.id, event, decision: "failed", ...where });
        if ((hook.on_failure ?? "end") === "end") throw new InfraFailure(`hook ${hook.id} failed`);
        continue;
      }
      if (d.call !== void 0) {
        const seq2 = this.log.entries.length + 1;
        d.call = d.call.map((c, i) => this.hostCallEntry(callId(seq2, i), c));
      }
      const logged = {};
      for (const k of LOGGED) if (d[k] !== void 0) logged[k] = d[k];
      const entry = this.append("hook", { hook: hook.id, event, decision: d.decision, ...logged, ...where });
      if (d.carry !== void 0) this.carried = d.carry;
      if (d.result !== void 0) this.ended = { result: d.result };
      if (d.call !== void 0) await this.hostCalls(d.call);
      if (d.decision === "allow") continue;
      this.fired.set(hook.id, { seq: entry.seq, with: w });
      acting.push(d);
      if (d.decision === "modify" && event === "post_response") {
        const originals = new Map(members.reply.tool_calls.map((c) => [c.call_id, c]));
        reply = { ...reply, tool_calls: d.calls.map((c) => ({ ...originals.get(c.call_id), tool: c.tool })) };
      } else if (d.decision === "modify" && event === "pre_check") {
        current = { tool: current.tool, args: d.args, ...current.raw !== void 0 && { raw: current.raw } };
      } else if (d.decision === "modify") current = { tool: current.tool, args: d.args };
      if (d.decision === "replace" && event === "user_prompt") message = d.text;
      else if (d.decision === "replace") replaced2 = d.text;
      if (ENDS_CHAIN.has(d.decision)) break;
    }
    return acting;
  }
  /** A host-run call as its `hook` entry logs it (§5.4, §7): its id, tool, arguments and their text in the harness's
   * form when it differs from the canonical one. */
  hostCallEntry(cid, c) {
    const text = this.argumentText({ args: c.args });
    return { call_id: cid, tool: c.tool, args: c.args, ...text !== canonical(c.args) && { args_text: text } };
  }
  /** A `post_response` decision's calls (§5.4): each counted as a call, run by its tool's binding, its answer logged as
   * its `tool_result`; no hooks run for them. */
  async hostCalls(calls) {
    for (const c of calls) {
      if (this.toolCallsUsed >= this.limits.max_tool_calls) throw new Ended("limit");
      for (let r = this; r; r = r.parent) r.toolCallsUsed += 1;
      const answer = checkAnswer(await this.host.call(c.tool, c.args), this.schemas.get(`tools.${c.tool}.output`));
      this.result(c, c.tool, answer);
    }
  }
  /** A decision's `call`: one `{tool, input}` or a non-empty list of them, each `tool` a declared tool and its `input`
   * passing the tool's check (§8); `render` a boolean. Null if they are wrong. */
  callsOf(out) {
    if (out.render !== void 0 && typeof out.render !== "boolean") return null;
    const items = Array.isArray(out.call) ? out.call : [out.call];
    if (items.length === 0 || !isJson(items)) return null;
    const tools = this.harness.tools ?? {};
    const calls = [];
    for (const c of items) {
      if (!isObject4(c) || Object.keys(c).length !== 2 || !("tool" in c) || !("input" in c) || typeof c.tool !== "string" || !Object.hasOwn(tools, c.tool) || c.tool === "core_spawn") return null;
      const level = tools[c.tool].check_arguments ?? this.harness.check_arguments ?? "schema";
      if (level === "schema" && !this.schemas.get(`tools.${c.tool}.input`)(c.input)) return null;
      if (level === "required" && requiredReasons(tools[c.tool].input, c.input).length > 0) return null;
      calls.push({ tool: c.tool, args: c.input });
    }
    return calls;
  }
  /** A `changed` condition (§5.5): whether the member's filled text differs from its text at the latest firing of this
   * hook or of a hook `of` names, in this run; true when none of them has fired. */
  changed(c, hook, w) {
    let latest;
    for (const id of [hook.id, ...[c.of ?? []].flat()]) {
      const f = this.fired.get(id);
      if (f !== void 0 && (latest === void 0 || f.seq > latest.seq)) latest = f;
    }
    return latest === void 0 || latest.with[c.changed] !== w[c.changed];
  }
  /** Whether the conditions that read only the log hold (§5.5), in order. */
  holds(when, hook, event, call, current, reply) {
    if (when.length === 0) return true;
    const resolve = (n) => resolveTool(this.harness, n) ?? n;
    const calls = finishedCalls(this.log.entries, this.scope, resolve);
    let pending = [];
    if (event === "post_response" && reply) {
      pending = reply.tool_calls.map((c) => ({ tool: resolve(c.tool), args: c.args, malformed: c.malformed !== void 0, finished: false }));
    } else if ((event === "pre_check" || event === "pre_tool") && current && call) {
      pending = [{ tool: current.tool, args: current.args, malformed: call.malformed !== void 0, finished: false }];
    }
    const currentStep = event === "pre_check" || event === "pre_tool" || event === "post_tool" ? this.step : void 0;
    for (const c of when) {
      if ("count" in c) {
        if (!inRange(count(c, this.log.entries, this.scope, hook.id, calls), c)) return false;
      } else if ("streak" in c && streak(c, this.log.entries, this.scope, hook.id, calls, pending, currentStep) < c.min) return false;
    }
    return true;
  }
  /** The host's token count for a hook's request (§5.5): `{tokens}`, with a cut that counts tokens also `messages`, one
   * count for each message of the conversation. */
  countTokens(input, conversation, perMessage) {
    if (!this.host.tokens) throw new InfraFailure("the host counts no tokens");
    const { view: _, ...rest } = input;
    const answer = this.host.tokens(rest);
    const isCount = (n) => typeof n === "number" && Number.isInteger(n) && n >= 0;
    if (!isObject4(answer) || !isCount(answer.tokens) || !Object.keys(answer).every((k) => k === "tokens" || k === "messages" || k === "window") || answer.window !== void 0 && !isCount(answer.window)) {
      throw new InfraFailure("malformed token count");
    }
    if (answer.messages !== void 0 && !(Array.isArray(answer.messages) && answer.messages.every(isCount))) {
      throw new InfraFailure("malformed token count");
    }
    if (perMessage && (answer.messages === void 0 || answer.messages.length !== conversation)) {
      throw new InfraFailure("the token count has no count for each message");
    }
    return {
      tokens: answer.tokens,
      window: answer.window ?? 0,
      ...answer.messages !== void 0 && { messages: answer.messages }
    };
  }
  /** One hook's decision (§5.4), or null if the hook failed. */
  async decide(hook, owner, event, input, w, head, groups, tool, ids) {
    const cap = (text) => excerpt(text, this.limits.max_hook_text);
    const capContext = (text) => excerpt(text, this.limits.max_context_text);
    const context = () => input.context.length;
    if (hook.run.startsWith("core_")) {
      if (hook.run === "core_defer") {
        if (this.parent) return null;
        return { hook, decision: "defer", ...w.text !== void 0 && { text: cap(w.text) } };
      }
      if (hook.run === "core_end") return { hook, decision: "end", ...w.text !== void 0 && { text: cap(w.text) } };
      if (hook.run === "core_context") {
        const whole = w.wrap === false || w.message !== void 0;
        const d2 = { hook, decision: "add_context", text: whole ? w.text : capContext(w.text) };
        for (const k of ["wrap", "message", ...PLACEMENT, "before"]) if (w[k] !== void 0) d2[k] = w[k];
        return d2;
      }
      if (hook.run === "core_replace") return { hook, decision: "replace", text: w.text };
      const failure = check(hook.run, w, this.step, this.turn, input.view);
      return failure === null ? { hook, decision: "allow" } : { hook, decision: PUSH_BACK[event], text: cap(failure) };
    }
    const schema4 = owner.schemas.get(`handlers.${hook.run}.input`);
    if (schema4 && !schema4(input)) return null;
    let answer;
    try {
      answer = await this.handlerAnswer(hook.run, input);
    } catch (e) {
      if (e instanceof InfraFailure) return null;
      throw e;
    }
    if (!isObject4(answer) || answer.ok !== true || Object.keys(answer).length !== 2 || !isObject4(answer.result)) return null;
    let out = answer.result;
    const decision = out.decision;
    if (typeof decision !== "string" || decision !== "allow" && !ALLOWED[event].includes(decision)) return null;
    const extra = {};
    if (event === "post_response" && ("call" in out || "render" in out)) {
      if (decision !== "allow" && decision !== "retry" && decision !== "end") return null;
      const calls = this.callsOf(out);
      if (calls === null) return null;
      extra.call = calls;
      if (out.render !== void 0) extra.render = out.render;
      const { call: _, render: __, ...rest } = out;
      out = rest;
    }
    if (event === "stop" && "carry" in out) {
      if (typeof out.carry !== "string" || !isJson(out.carry)) return null;
      extra.carry = out.carry;
      const { carry: _, ...rest } = out;
      out = rest;
    }
    const d = this.decision(hook, event, input, out, decision, head, groups, cap, capContext, context, tool, ids);
    return d === null ? null : { ...d, ...extra };
  }
  /** A handler's decision without its `call`, `render` and `carry` (§5.4), or null if it is wrong. */
  decision(hook, event, input, out, decision, head, groups, cap, capContext, context, tool, ids) {
    const members = Object.keys(out).filter((k) => k !== "decision").sort().join(",");
    const names = members === "" ? [] : members.split(",");
    if (decision === "allow") return members === "" ? { hook, decision } : null;
    if (decision === "modify" && event === "pre_check") return this.repair(hook, out, members);
    if (decision === "modify" && event === "post_response") return changedCalls(hook, out, members, ids ?? []);
    if (decision === "retry") return this.retry(hook, out, context(), head, groups, cap);
    if (decision === "end") {
      if (!names.every((k) => k === "text" || k === "result")) return null;
      if (out.text !== void 0 && (typeof out.text !== "string" || !isJson(out.text))) return null;
      if (out.result !== void 0 && !isJson(out.result)) return null;
      return {
        hook,
        decision,
        ...out.text !== void 0 && { text: cap(out.text) },
        ...out.result !== void 0 && { result: out.result }
      };
    }
    if (decision === "defer") {
      if (this.parent || members !== "" && members !== "text") return null;
      if (out.text !== void 0 && (typeof out.text !== "string" || !isJson(out.text))) return null;
      return { hook, decision, ...out.text !== void 0 && { text: cap(out.text) } };
    }
    if (decision === "reject") {
      if (members !== "text" || typeof out.text !== "string" || !isJson(out.text)) return null;
      return { hook, decision, text: out.text };
    }
    if (decision === "rewrite") return rewrite(hook, out, names, input.context);
    if (decision === "replace" && event === "user_prompt") {
      if (members !== "text" || typeof out.text !== "string" || !isJson(out.text)) return null;
      return { hook, decision, text: out.text };
    }
    if (decision === "modify") {
      if (members !== "args" && members !== "args,text") return null;
      if (out.text !== void 0 && typeof out.text !== "string") return null;
      if (!isJson(out.args) || !this.schemas.get(`tools.${tool}.input`)(out.args)) return null;
      return { hook, decision, args: out.args, ...out.text !== void 0 && { text: cap(out.text) } };
    }
    if (decision === "replace_context") {
      const rc = this.replacement(out, context(), head, groups, cap);
      return rc && { hook, decision, ...rc };
    }
    if (decision === "add_context" || decision === "continue") {
      const allowed = [
        "text",
        "wrap",
        "message",
        ...PLACEMENT,
        ...decision === "continue" ? ["request", "sticky"] : [],
        ...decision === "add_context" && event === "user_prompt" ? ["before"] : []
      ];
      if (!names.includes("text") || names.some((m) => !allowed.includes(m))) return null;
      if (typeof out.text !== "string" || !isJson(out.text)) return null;
      if (out.wrap !== void 0 && (typeof out.wrap !== "boolean" || !(decision === "continue" || WRAPS.has(event)))) return null;
      const message = out.message;
      if (message !== void 0 && (event !== "session_start" || !isContextMessage(message))) return null;
      const placement = this.placement(out, out.wrap === false);
      if (placement === null) return null;
      const params = this.params(out);
      if (params === null) return null;
      if (out.before !== void 0) {
        if (typeof out.before !== "boolean" || out.wrap !== false || out.join !== void 0 || out.lead !== void 0) return null;
        placement.before = out.before;
      }
      const whole = out.wrap === false || message !== void 0;
      return {
        hook,
        decision,
        text: whole ? out.text : decision === "add_context" ? capContext(out.text) : cap(out.text),
        ...out.wrap !== void 0 && { wrap: out.wrap },
        ...message !== void 0 && { message },
        ...placement,
        ...params
      };
    }
    if (WRAPPED_RESULTS.has(`${event} ${decision}`) && members === "text,wrap") {
      if (typeof out.text !== "string" || !isJson(out.text) || typeof out.wrap !== "boolean") return null;
      return { hook, decision, text: out.wrap ? cap(out.text) : out.text, wrap: out.wrap };
    }
    if (members !== "text" || typeof out.text !== "string" || !isJson(out.text)) return null;
    return { hook, decision, text: cap(out.text) };
  }
  /** The placement members of a decision's text (§5.4): `role` (user, developer, system), `join` ("parts" or a
   * separator), `lead` and `transient` (request, until_tool), only on an unwrapped text; `transient` neither with
   * `join` nor with `lead`. Null if they are wrong. */
  placement(out, unwrapped) {
    const d = {};
    if (PLACEMENT.every((k) => out[k] === void 0)) return d;
    if (!unwrapped) return null;
    if (out.role !== void 0) {
      if (!["user", "developer", "system"].includes(out.role)) return null;
      d.role = out.role;
    }
    if (out.join !== void 0) {
      if (typeof out.join !== "string" || !isJson(out.join)) return null;
      d.join = out.join;
    }
    if (out.lead !== void 0) {
      if (typeof out.lead !== "boolean") return null;
      d.lead = out.lead;
    }
    if (out.transient !== void 0) {
      if (out.transient !== "request" && out.transient !== "until_tool") return null;
      if (out.join !== void 0 || out.lead !== void 0) return null;
      d.transient = out.transient;
    }
    return d;
  }
  /** A decision's request parameters (§9.5): `request` and `sticky`. Null if they are wrong. */
  params(out) {
    if (out.request === void 0) return out.sticky === void 0 ? {} : null;
    const request = requestParams(out.request, this.harness);
    if (request === null) return null;
    if (out.sticky !== void 0 && typeof out.sticky !== "boolean") return null;
    return { request, ...out.sticky !== void 0 && { sticky: out.sticky } };
  }
  /** A `retry` (§5.4): optional `text`, `wrap`, `keep_reply`, a `replace_context` in that decision's shape, the
   * placement of its text (its `transient` also for the kept reply) and request parameters. */
  retry(hook, out, context, head, groups, cap) {
    const names = Object.keys(out).filter((k) => k !== "decision");
    if (names.some((k) => !["text", "wrap", "keep_reply", "replace_context", ...PLACEMENT, "request", "sticky"].includes(k))) return null;
    if (out.wrap !== void 0 && typeof out.wrap !== "boolean" || out.keep_reply !== void 0 && typeof out.keep_reply !== "boolean") return null;
    if (out.text !== void 0 && (typeof out.text !== "string" || !isJson(out.text))) return null;
    const unwrapped = out.text === void 0 ? PLACEMENT.every((k) => k === "transient" || out[k] === void 0) : out.wrap === false;
    const placement = this.placement(out, unwrapped);
    if (placement === null) return null;
    const params = this.params(out);
    if (params === null) return null;
    const d = { hook, decision: "retry", ...placement, ...params };
    if (out.text !== void 0) d.text = out.wrap === false ? out.text : cap(out.text);
    if (out.wrap !== void 0) d.wrap = out.wrap;
    if (out.keep_reply !== void 0) d.keep_reply = out.keep_reply;
    if (out.replace_context !== void 0) {
      if (!isObject4(out.replace_context)) return null;
      const rc = this.replacement(out.replace_context, context, head, groups, cap);
      if (!rc) return null;
      d.replace_context = rc;
    }
    return d;
  }
  /** A `replace_context`'s members (§5.4), on `pre_request` or inside a `retry`: `text` with optional `keep` (at most
   * the conversation's messages) and `wrap`, or a `messages` list; either with an optional `system`. `context` is the
   * number of the hook input's context messages, `head` how many of them are context messages and `groups` their
   * groups. Unwrapped texts, the list's and `system` are whole. */
  replacement(out, context, head, groups, cap) {
    const names = Object.keys(out).filter((k) => k !== "decision");
    if (names.some((k) => !["text", "keep", "wrap", "messages", "system"].includes(k))) return null;
    if (out.system !== void 0 && (typeof out.system !== "string" || !isJson(out.system))) return null;
    const system = out.system !== void 0 ? { system: out.system } : {};
    if (out.messages !== void 0) {
      if (out.text !== void 0 || out.keep !== void 0 || out.wrap !== void 0 || !Array.isArray(out.messages)) return null;
      const seen = /* @__PURE__ */ new Set();
      const named = /* @__PURE__ */ new Set();
      const messages = [];
      for (const m of out.messages) {
        if (!isObject4(m)) return null;
        const keys = Object.keys(m).sort().join(",");
        if (keys === "keep") {
          const i = m.keep;
          if (!Number.isInteger(i) || i < head || i >= context || seen.has(i)) return null;
          seen.add(i);
          messages.push({ keep: i });
        } else if (keys === "context") {
          if (typeof m.context !== "string" || !groups.includes(m.context) || named.has(m.context)) return null;
          named.add(m.context);
          messages.push({ context: m.context });
        } else {
          const extra = Object.keys(m).filter((k) => k !== "role" && k !== "text");
          if (!["user", "assistant", "developer", "system"].includes(m.role) || typeof m.text !== "string" || !isJson(m.text)) return null;
          if (extra.some((k) => !PLACEMENT.includes(k) || k === "role")) return null;
          const placement = this.placement({ ...m, role: void 0 }, true);
          if (placement === null || m.role === "assistant" && (m.join !== void 0 || m.lead !== void 0)) return null;
          messages.push({ role: m.role, text: m.text, ...placement });
        }
      }
      return { messages, ...system };
    }
    if (typeof out.text !== "string" || !isJson(out.text)) return null;
    const keep = out.keep;
    if (keep !== void 0 && !(Number.isInteger(keep) && keep >= 0 && keep <= context - head)) return null;
    if (out.wrap !== void 0 && typeof out.wrap !== "boolean") return null;
    return {
      text: out.wrap === false ? out.text : cap(out.text),
      ...keep !== void 0 && { keep },
      ...out.wrap !== void 0 && { wrap: out.wrap },
      ...system
    };
  }
  /** A `pre_check` `modify` (§5.4): `args`, `shown` and, with `shown: modified`, an optional `args_text` that reads as
   * `args`. The arguments are checked against the schema afterwards, as any call's. */
  repair(hook, out, members) {
    if (members !== "args,shown" && members !== "args,args_text,shown" || out.shown !== "model" && out.shown !== "modified") return null;
    if (!isJson(out.args)) return null;
    const given = out.args_text;
    if (given !== void 0 && (out.shown !== "modified" || typeof given !== "string" || !isJson(given) || !reads(given, out.args))) return null;
    const args = out.args;
    const d = { hook, decision: "modify", args, shown: out.shown, ...given !== void 0 && { given } };
    if (out.shown === "modified") {
      const text = this.modifiedText(args, given);
      if (text !== canonical(args)) d.args_text = text;
    }
    return d;
  }
};
function changedCalls(hook, out, members, ids) {
  const calls = out.calls;
  if (members !== "calls" || !Array.isArray(calls) || !isJson(calls)) return null;
  const seen = /* @__PURE__ */ new Set();
  for (const c of calls) {
    const keys = Object.keys(c ?? {}).sort().join(",");
    if (!isObject4(c) || keys !== "call_id,tool" && keys !== "call_id,tool,transient" || typeof c.tool !== "string" || typeof c.call_id !== "string" || !ids.includes(c.call_id) || seen.has(c.call_id)) return null;
    if (c.transient !== void 0 && c.transient !== "request" && c.transient !== "until_tool") return null;
    seen.add(c.call_id);
  }
  return {
    hook,
    decision: "modify",
    calls: calls.map((c) => ({ call_id: c.call_id, tool: c.tool, ...c.transient !== void 0 && { transient: c.transient } }))
  };
}
function rewrite(hook, out, names, context) {
  if (!names.includes("results") || names.some((k) => k !== "results" && k !== "transient")) return null;
  if (out.transient !== void 0 && typeof out.transient !== "boolean") return null;
  const results = out.results;
  if (!Array.isArray(results) || results.length === 0) return null;
  const tools = new Set(context.flatMap((m) => isObject4(m) && m.role === "tool" ? [m.call_id] : []));
  const seen = /* @__PURE__ */ new Set();
  for (const r of results) {
    if (!isObject4(r) || Object.keys(r).sort().join(",") !== "call_id,text" || typeof r.call_id !== "string" || typeof r.text !== "string" || !isJson(r.text) || !tools.has(r.call_id) || seen.has(r.call_id)) return null;
    seen.add(r.call_id);
  }
  const d = { hook, decision: "rewrite", results: results.map((r) => ({ call_id: r.call_id, text: r.text })) };
  if (out.transient !== void 0) d.transient = out.transient;
  return d;
}
function requestParams(v, harness) {
  if (!isObject4(v) || !isJson(v)) return null;
  for (const [k, x] of Object.entries(v)) {
    if (k === "max_tokens" && Number.isInteger(x) && x >= 0) continue;
    if (k === "reasoning_effort" && typeof x === "string") continue;
    if (k === "tool_choice" && (x === "auto" || x === "none" || x === "required")) continue;
    if (k === "tools" && Array.isArray(x) && new Set(x).size === x.length && x.every((t) => typeof t === "string" && Object.hasOwn(harness.tools ?? {}, t))) continue;
    if ((k === "temperature" || k === "top_p") && typeof x === "number" && x >= 0) continue;
    if (k === "n" && Number.isInteger(x) && x >= 1) continue;
    if (k === "response_format" && isResponseFormat(x)) continue;
    if (k === "reply_check" && isReplyCheck(x)) continue;
    return null;
  }
  return v;
}
function isReplyCheck(v) {
  if (!isObject4(v) || !Object.keys(v).every((k) => k === "schema" || k === "lenient")) return false;
  const lenient = v.lenient ?? false;
  if (!(typeof lenient === "boolean" || Array.isArray(lenient) && lenient.length > 0 && new Set(lenient).size === lenient.length && lenient.every((r) => typeof r === "string" && REPAIRS.includes(r)))) return false;
  if (v.schema === void 0) return true;
  if (!isObject4(v.schema)) return false;
  try {
    compileSchema(v.schema);
    return true;
  } catch {
    return false;
  }
}
function checkSession(v) {
  if (v === null || v === void 0) return null;
  const ok = isObject4(v) && "id" in v && "position" in v && Object.keys(v).every((k) => ["id", "position", "runs", "carry", "resume"].includes(k)) && (v.resume === void 0 || isResume(v.resume)) && typeof v.id === "string" && v.id !== "" && typeof v.position === "number" && Number.isInteger(v.position) && v.position >= 1 && typeof (v.carry ?? "") === "string" && Array.isArray(v.runs ?? []) && (v.runs ?? []).every((r) => isObject4(r) && Object.keys(r).length === 2 && typeof r.task === "string" && typeof r.answer === "string") && isJson(v);
  if (!ok) throw new InfraFailure("malformed session");
  return v;
}
function isResume(v) {
  if (!isObject4(v) || Object.keys(v).length !== 2 || !Array.isArray(v.conversation) || !Array.isArray(v.answers) || !v.conversation.every(isMessage)) return false;
  return v.answers.every((a) => {
    if (!isObject4(a) || typeof a.call_id !== "string") return false;
    const keys = Object.keys(a).filter((k) => k !== "call_id").sort().join(",");
    return keys === "expired" && a.expired === true || keys === "ok,result" && a.ok === true || keys === "ok,text" && a.ok === false && typeof a.text === "string";
  });
}
var FORMAT_NAME = /^[a-zA-Z0-9_-]{1,64}$/;
function isResponseFormat(v) {
  if (!isObject4(v) || !Object.hasOwn(v, "name") || !Object.hasOwn(v, "schema") || !Object.keys(v).every((k) => k === "name" || k === "schema" || k === "strict") || typeof v.name !== "string" || !FORMAT_NAME.test(v.name) || !isObject4(v.schema) || v.strict !== void 0 && typeof v.strict !== "boolean") return false;
  try {
    compileSchema(v.schema);
    return true;
  } catch {
    return false;
  }
}
function isContextMessage(m) {
  if (!isObject4(m) || !["system", "developer", "user", "assistant"].includes(m.role)) return false;
  if (m.role === "assistant" && Object.keys(m).length !== 1) return false;
  return Object.keys(m).every((k) => k === "role" || k === "group" && typeof m.group === "string" && isJson(m.group) || k === "lead" && typeof m.lead === "boolean");
}
function matches(match, key2) {
  if (match === void 0 || match === "*") return true;
  return key2 !== void 0 && (Array.isArray(match) ? match.includes(key2) : match === key2);
}
function check(run2, w, step, turn, entries) {
  const calls = entries.filter((e) => "tool" in e);
  const successful = (tool) => (e) => e.tool === tool && e.ok;
  const seen = (e) => e.step < step;
  if (run2 === "core_called_since") {
    const tools = [w.tool].flat();
    const named = tools.join(" or ");
    if (w.since === TURN) {
      if (calls.some((e) => tools.some((t) => successful(t)(e)) && seen(e) && e.step > turn)) return null;
      return `${named} not called this turn`;
    }
    const since = w.since === void 0 ? -1 : calls.findLastIndex(successful(w.since));
    if (calls.slice(since + 1).some((e) => tools.some((t) => successful(t)(e)) && seen(e))) return null;
    return since >= 0 ? `${named} not called since the last ${w.since}` : `${named} not called yet`;
  }
  if (run2 === "core_last_result") {
    const last = calls.filter((e) => successful(w.tool)(e) && seen(e)).at(-1);
    if (last === void 0 || !last.ok) return `${w.tool} has no successful call yet`;
    const value = at(last.result, w.path);
    return value !== void 0 && canonical(value) === canonical(w.eq) ? null : `last ${w.tool} result ${w.path} is not ${canonical(w.eq)}`;
  }
  if (run2 === "core_count") {
    return calls.filter(successful(w.tool)).length < w.max ? null : `${w.tool} limit reached (${canonical(w.max)})`;
  }
  return w.text;
}
function at(value, path) {
  if (path === "") return value;
  let v = value;
  for (const segment of path.split(".")) {
    if (Array.isArray(v) && /^(0|[1-9][0-9]*)$/.test(segment)) v = v[Number(segment)];
    else if (isObject4(v) && Object.hasOwn(v, segment)) v = v[segment];
    else return void 0;
  }
  return v;
}
var isObject4 = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
function isResponseCall(c) {
  if (!isObject4(c) || typeof c.tool !== "string" || "args" in c === "malformed" in c) return false;
  if (c.call_id !== void 0 && typeof c.call_id !== "string") return false;
  if ("malformed" in c) {
    return typeof c.malformed === "string" && (c.parse_error === void 0 || typeof c.parse_error === "string") && c.raw === void 0;
  }
  const empty = c.raw === "" && isObject4(c.args) && Object.keys(c.args).length === 0;
  return c.parse_error === void 0 && (c.raw === void 0 || empty || typeof c.raw === "string" && reads(c.raw, c.args));
}
function reads(raw, args) {
  try {
    return canonical(JSON.parse(raw)) === canonical(args);
  } catch {
    return false;
  }
}
function checkResponse(v) {
  const ok = isObject4(v) && (v.text === void 0 || typeof v.text === "string") && (v.reasoning === void 0 || typeof v.reasoning === "string") && (v.reasoning_opaque === void 0 || isObject4(v.reasoning_opaque) && Object.keys(v.reasoning_opaque).length === 2 && typeof v.reasoning_opaque.provider === "string" && "data" in v.reasoning_opaque) && (v.usage === void 0 || isObject4(v.usage)) && (v.finish === void 0 || typeof v.finish === "string") && (v.failure === void 0 || typeof v.failure === "string") && (v.cached === void 0 || typeof v.cached === "boolean") && (v.tool_calls === void 0 || Array.isArray(v.tool_calls) && v.tool_calls.every(isResponseCall)) && (v.attempts === void 0 || Array.isArray(v.attempts) && v.attempts.every((a) => typeof a === "string"));
  if (!ok || !isJson(v)) throw new InfraFailure("malformed model response");
  return v;
}
function checkAnswer(v, output) {
  if (isObject4(v) && v.ok === true && Object.keys(v).length === 2 && "result" in v && isJson(v.result)) {
    if (output && !output(v.result)) throw new InfraFailure("result fails the output schema");
    return { ok: true, result: v.result };
  }
  if (isObject4(v) && v.ok === false && Object.keys(v).length === 2 && typeof v.error === "string" && isJson(v.error)) {
    return { ok: false, error: v.error };
  }
  throw new InfraFailure("malformed binding answer");
}
function isJson(v) {
  try {
    canonical(v);
    return true;
  } catch {
    return false;
  }
}

// ../../engines/ts/src/hosted.ts
var NOT_RUN = "This call was not run.";
var HostedRun = class {
  constructor(harness, options = {}) {
    this.harness = harness;
    this.options = options;
    const self2 = this;
    const host = {
      user: () => new Promise((resolve, reject) => {
        if (self2.aborted) return reject(new HostEnd("the host ended the run"));
        if (self2.closed) return resolve(null);
        self2.userAnswer = resolve;
        self2.userFail = reject;
        self2.push({ t: "user" });
      }),
      model: (request) => new Promise((answer, fail) => self2.push({ t: "request", request, answer, fail })),
      call: (tool, args, meta) => new Promise((answer, fail) => {
        if (meta === void 0) {
          if (!options.handler) return fail(new InfraFailure(`${tool}: the host binds no handlers`));
          return options.handler(tool, args).then(
            (a) => {
              self2.recorded.tools.push({ id: tool, ...a });
              answer(a);
            },
            (err) => {
              self2.recorded.tools.push({ id: tool, unreachable: true });
              fail(err);
            }
          );
        }
        self2.push({ t: "call", call_id: meta.call_id, tool, args, answer, fail });
      }),
      interrupts: () => [],
      hostValues: options.values ? () => self2.recorded.values ??= options.values() : void 0,
      hostText: options.hostText && ((text, tool, args) => {
        const t = options.hostText(text, tool, args);
        self2.recorded.hostText.push({ text: t ?? null });
        return t;
      }),
      entry: (e) => {
        self2.entries.push(e);
        options.onEntry?.(e);
        self2.push({ t: "entry", e });
      }
    };
    this.done = run(harness, host).then(
      (log) => {
        this.end(String(log.entries.at(-1)?.reason ?? "stop"));
        return log;
      },
      (err) => {
        this.end("infra_failure");
        throw err;
      }
    );
    this.done.catch(() => {
    });
  }
  events = [];
  entries = [];
  /** The run's log once it ended. */
  done;
  waiters = [];
  userAnswer = null;
  userFail = null;
  aborted = false;
  answered = /* @__PURE__ */ new Set();
  closed = false;
  reason = null;
  /** What the host gave the engine, as a fixture's files record it (§14): the run replays from `fixture()`. */
  recorded = {
    model: [],
    tools: [],
    user: [],
    hostText: [],
    values: void 0
  };
  end(reason) {
    if (this.reason !== null) return;
    this.reason = reason;
    this.push({ t: "ended", reason });
  }
  push(e) {
    this.events.push(e);
    const waiting = this.waiters;
    this.waiters = [];
    for (const w of waiting) w();
  }
  /** The first event at or after `from` that `pick` takes, as its index; waits for it. */
  async find(from, pick) {
    for (let i = from; ; i++) {
      while (i >= this.events.length) await new Promise((r) => this.waiters.push(r));
      if (pick(this.events[i], i)) return i;
    }
  }
  /** The engine's next action that the host has not answered: a request to send, a user message to give, or the
   * run's end. */
  async next() {
    const i = await this.find(0, (e2) => e2.t === "request" && !this.answered.has(e2) || e2.t === "user" && !this.answered.has(e2) || e2.t === "ended");
    const e = this.events[i];
    if (e.t === "request") return { kind: "request", request: e.request };
    if (e.t === "user") return { kind: "user" };
    return { kind: "ended", reason: e.reason };
  }
  /** The user's message: the engine's next action once its `user_prompt` and `session_start` hooks ran. A `user` action
   * means the message was denied (its text is `denial()`). */
  async submit(text) {
    const pending = await this.next();
    if (pending.kind !== "user") throw new Error(`the engine waits for no user message (${pending.kind})`);
    this.answerUser(text);
    return this.next();
  }
  answerUser(text) {
    const e = [...this.events].reverse().find((x) => x.t === "user" && !this.answered.has(x));
    if (e) this.answered.add(e);
    if (text !== null) this.recorded.user.push({ text });
    const answer = this.userAnswer;
    this.userAnswer = this.userFail = null;
    answer?.(text);
  }
  /** The text of the latest denial of a user message (`user_prompt` `deny`), for a host that drops the prompt. */
  denial() {
    const deny = [...this.entries].reverse().find((e) => e.type === "hook" && e.event === "user_prompt" && e.decision === "deny");
    return typeof deny?.text === "string" ? deny.text : "";
  }
  /** The host's model answered the pending request; resolves once the reply's `post_response` hooks ran. */
  async respond(response) {
    const i = this.events.findIndex((e2) => e2.t === "request" && !this.answered.has(e2));
    if (i < 0) throw new Error("no request is waiting for a response");
    const e = this.events[i];
    this.answered.add(e);
    this.recorded.model.push(structuredClone(response));
    e.answer(response);
    const a = await this.find(i + 1, (x) => x.t === "entry" && x.e.type === "assistant" && x.e.depth === void 0 || x.t === "ended");
    if (this.events[a].t === "ended") return { kind: "ended", reason: this.reason };
    const past = await this.find(a + 1, (x) => !(x.t === "entry" && x.e.type === "hook" && x.e.event === "post_response"));
    const decisions = this.events.slice(a + 1, past).map((x) => x.e.decision);
    if (decisions.includes("end")) {
      await this.find(past, (x) => x.t === "ended");
      return { kind: "ended", reason: this.reason };
    }
    if (decisions.includes("retry")) {
      const next = await this.next();
      if (next.kind === "request") return { kind: "retry", request: next.request };
      return { kind: "ended", reason: this.reason ?? "stop" };
    }
    return { kind: "go" };
  }
  /** Whether the engine runs the reply's call `callId`, and with what arguments; or the text the model reads in its
   * place (a deny, an unknown tool, failed arguments, a call a `post_response` `modify` dropped). */
  async verdict(callId2) {
    const about = (x) => x.t === "call" && x.call_id === callId2 || x.t === "entry" && x.e.call_id === callId2;
    const past = (x) => x.t === "request" || x.t === "user" || x.t === "ended";
    const start = await this.replyStart(callId2);
    if (this.events[start].t === "ended") return { run: false, text: NOT_RUN };
    const order = this.events[start].e.tool_calls.map((c) => c.call_id);
    const reordered = (x) => x.t === "call" && !this.answered.has(x) && order.indexOf(x.call_id) > order.indexOf(callId2);
    const first = await this.find(start + 1, (x) => about(x) || past(x) || reordered(x));
    const e0 = this.events[first];
    if (e0.t === "call" && e0.call_id !== callId2) {
      this.answered.add(e0);
      e0.fail(new InfraFailure(`hosted: the harness reordered the reply's calls (${e0.call_id} before ${callId2})`));
      return { run: false, text: NOT_RUN };
    }
    if (past(e0)) return { run: false, text: NOT_RUN };
    const decided = await this.find(first, (x) => x.t === "call" && x.call_id === callId2 || !about(x));
    const e = this.events[decided];
    if (e.t === "call" && e.call_id === callId2) {
      return this.answered.has(e) ? { run: false, text: NOT_RUN } : { run: true, tool: e.tool, args: e.args };
    }
    return { run: false, text: this.shownText(callId2) };
  }
  /** The host ran the call: its answer goes to the engine. */
  ran(callId2, answer) {
    const e = this.events.find((x) => x.t === "call" && x.call_id === callId2 && !this.answered.has(x));
    if (!e) throw new Error(`no call ${callId2} is waiting for its answer`);
    this.answered.add(e);
    this.recorded.tools.push({ id: e.tool, ...answer });
    e.answer(answer);
  }
  /** What the model reads of call `callId`, once the engine is done with it (its result checked, its `post_tool` hooks
   * run). */
  async shown(callId2) {
    const at2 = await this.find(0, (x) => x.t === "call" && x.call_id === callId2 || x.t === "ended");
    if (this.events[at2].t === "call") await this.find(at2 + 1, (x) => !(x.t === "entry" && x.e.call_id === callId2));
    return this.shownText(callId2);
  }
  /** The texts a request carries after its latest assistant message besides tool results: the contexts the engine
   * added after the calls (`post_tool`, `pre_request`, `stop` `add_context` and `continue`), for a host that can only
   * attach text to its own next request. */
  static contexts(request) {
    const last = request.messages.map((m) => m.role).lastIndexOf("assistant");
    return request.messages.slice(last + 1).filter((m) => m.role !== "tool").map((m) => m.text);
  }
  /** The run as a fixture's input files (§14): replaying them with the engine's own run gives this run's log. A run the
   * host aborted records the model's end. */
  fixture() {
    const jsonl = (xs) => xs.map((x) => `${JSON.stringify(x)}
`).join("");
    const files = {
      harness: JSON.stringify(this.harness),
      model: jsonl(this.recorded.model),
      tools: jsonl(this.recorded.tools),
      user: jsonl(this.recorded.user)
    };
    if (this.recorded.values !== void 0) files.host_values = JSON.stringify(this.recorded.values);
    if (this.recorded.hostText.length > 0) files.host_text = jsonl(this.recorded.hostText);
    return files;
  }
  /** The host's conversation is over: the engine's next `user()` gets null and the run ends. */
  close() {
    this.closed = true;
    if (this.userAnswer) this.answerUser(null);
  }
  /** The host can't send the pending request as the engine rendered it (§15: what a host can't carry fails the run):
   * the run ends as an infrastructure failure. */
  fail(message) {
    const e = this.events.find((x) => x.t === "request" && !this.answered.has(x));
    if (!e) throw new Error("no request is waiting for a response");
    this.answered.add(e);
    this.recorded.model.push({ error: message });
    e.fail(new InfraFailure(message));
  }
  /** Stop the run from the host's side (`host_end`). */
  abort() {
    this.closed = true;
    this.aborted = true;
    if (this.events.some((e) => e.t === "request" && !this.answered.has(e))) this.recorded.model.push({ end: true });
    for (const e of this.events) {
      if ((e.t === "request" || e.t === "call") && !this.answered.has(e)) {
        this.answered.add(e);
        e.fail(new HostEnd("the host ended the run"));
      }
    }
    const fail = this.userFail;
    if (this.userAnswer && fail) {
      const e = [...this.events].reverse().find((x) => x.t === "user" && !this.answered.has(x));
      if (e) this.answered.add(e);
      this.userAnswer = this.userFail = null;
      this.recorded.user.push({ end: true });
      fail(new HostEnd("the host ended the run"));
    }
  }
  /** Index of the assistant entry whose reply holds `callId` (waits for it), or of the run's end. */
  replyStart(callId2) {
    return this.find(0, (x) => x.t === "ended" || x.t === "entry" && x.e.type === "assistant" && x.e.tool_calls.some((c) => c.call_id === callId2));
  }
  shownText(callId2) {
    const request = render(this.harness, this.entries, TOP);
    const m = request.messages.find((x) => x.role === "tool" && x.call_id === callId2);
    return m?.text ?? NOT_RUN;
  }
};

// src/fausth.ts
var dirname = (p) => p.includes("/") ? p.slice(0, p.lastIndexOf("/")) || "/" : ".";
var join = (base, rel) => rel.startsWith("/") ? rel : `${base}/${rel}`;
async function readHarnessFile(read, path, seen = []) {
  if (seen.includes(path)) throw new Error(`${path} includes itself`);
  const base = dirname(path);
  const walk = async (v) => {
    if (Array.isArray(v)) return Promise.all(v.map(walk));
    if (v !== null && typeof v === "object") {
      const keys = Object.keys(v);
      if (keys.length === 1 && keys[0] === "$include" && typeof v.$include === "string") {
        return readHarnessFile(read, join(base, v.$include), [...seen, path]);
      }
      const out = {};
      for (const [k, x] of Object.entries(v)) out[k] = await walk(x);
      return out;
    }
    return v;
  };
  return walk(readHarness(await read(path)));
}
export {
  HostedRun,
  NOT_RUN,
  SPEC,
  canonical,
  harnessErrors,
  readHarness,
  readHarnessFile
};
