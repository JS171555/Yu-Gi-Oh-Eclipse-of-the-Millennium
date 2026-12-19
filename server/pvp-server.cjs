"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports2, module2) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module2.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: /* @__PURE__ */ Symbol("kIsForOnEventAttribute"),
      kListener: /* @__PURE__ */ Symbol("kListener"),
      kStatusCode: /* @__PURE__ */ Symbol("status-code"),
      kWebSocket: /* @__PURE__ */ Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports2, module2) {
    "use strict";
    var { websocketMask, websocketUnmask } = require("http");
    var {
      types: { isAnyArrayBuffer }
    } = require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module2.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module2.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module2.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = require("bufferutil");
        module2.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module2.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports2, module2) {
    "use strict";
    var kDone = /* @__PURE__ */ Symbol("kDone");
    var kRun = /* @__PURE__ */ Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module2.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports2, module2) {
    "use strict";
    var zlib = require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = /* @__PURE__ */ Symbol("permessage-deflate");
    var kTotalLength = /* @__PURE__ */ Symbol("total-length");
    var kCallback = /* @__PURE__ */ Symbol("callback");
    var kBuffers = /* @__PURE__ */ Symbol("buffers");
    var kError = /* @__PURE__ */ Symbol("error");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        const params = response[0];
        if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          const err = this._inflate[kError];
          if (err) {
            this._inflate.close();
            this._inflate = null;
            callback(err);
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module2.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this[kError] = new RangeError("Max payload size exceeded");
      this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      this[kError][kStatusCode] = 1009;
      this.removeListener("data", inflateOnData);
      this.reset();
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      if (this[kError]) {
        this[kCallback](this[kError]);
        return;
      }
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports2, module2) {
    "use strict";
    var { isUtf8 } = require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module2.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module2.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = require("utf-8-validate");
        module2.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports2, module2) {
    "use strict";
    var { Writable } = require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        if (n === this._buffers[0].length) {
          const buf = this._buffers.shift();
          if (!this._fin && !this._compressed && this._state === GET_DATA && buf.length !== buf.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(buf);
            return dst2;
          }
          return buf;
        }
        if (n < this._buffers[0].length) {
          const buf = this._buffers[0];
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + n,
            buf.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(buf.buffer, buf.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(buf.buffer, buf.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[0];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(this._buffers.shift(), offset);
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[0] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this._loop = false;
              return;
          }
        } while (this._loop);
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[0];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error2 = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error2);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error2 = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error2);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error2 = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error2);
            return;
          }
          if (!this._fragmented) {
            const error2 = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error2);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error2 = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error2);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error2 = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error2);
            return;
          }
          if (compressed) {
            const error2 = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error2);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error2 = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error2);
            return;
          }
        } else {
          const error2 = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error2);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error2 = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error2);
            return;
          }
        } else if (this._masked) {
          const error2 = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error2);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error2 = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error2);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error2 = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error2);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error2 = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error2);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error2 = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error2);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error2 = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error2);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error2 = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error2);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error2 = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error2);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module2.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports2, module2) {
    "use strict";
    var { Duplex } = require("stream");
    var { randomFillSync } = require("crypto");
    var {
      types: { isUint8Array }
    } = require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = /* @__PURE__ */ Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module2.exports = Sender2;
    function callCallbacks(sender, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender, err, cb) {
      callCallbacks(sender, err, cb);
      sender.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports2, module2) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = /* @__PURE__ */ Symbol("kCode");
    var kData = /* @__PURE__ */ Symbol("kData");
    var kError = /* @__PURE__ */ Symbol("kError");
    var kMessage = /* @__PURE__ */ Symbol("kMessage");
    var kReason = /* @__PURE__ */ Symbol("kReason");
    var kTarget = /* @__PURE__ */ Symbol("kTarget");
    var kType = /* @__PURE__ */ Symbol("kType");
    var kWasClean = /* @__PURE__ */ Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error2) {
            const event = new ErrorEvent("error", {
              error: error2,
              message: error2.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module2.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module2.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var https = require("https");
    var http = require("http");
    var net = require("net");
    var querystring = require("querystring");
    var tls = require("tls");
    var { randomBytes, createHash } = require("crypto");
    var { Duplex, Readable } = require("stream");
    var { URL } = require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = /* @__PURE__ */ Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module2.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("response", (res) => {
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume2, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume2, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume2(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports2, module2) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error2(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error2(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module2.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports2, module2) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module2.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports2, module2) {
    "use strict";
    var EventEmitter = require("events");
    var http = require("http");
    var { Duplex } = require("stream");
    var { createHash } = require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message);
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module2.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// server/authoritative-server.ts
var authoritative_server_exports = {};
__export(authoritative_server_exports, {
  GRACE_MS: () => GRACE_MS,
  createPvpServer: () => createPvpServer
});
module.exports = __toCommonJS(authoritative_server_exports);
var import_node_http = require("node:http");
var import_node_crypto = require("node:crypto");

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);

// src/data/cards.json
var cards_default = [{ id: 1, name: "Blue-eyes White Dragon", kind: "monster", type: "Dragon", attribute: "Light", level: 8, atk: 3e3, def: 2500, stars: ["Sun", "Mars"], password: "89631139", starchips: 999999, description: "An extremely rare card with unsurpassed attack and defense power." }, { id: 2, name: "Mystical Elf", kind: "monster", type: "Spellcaster", attribute: "Light", level: 4, atk: 800, def: 2e3, stars: ["Sun", "Jupiter"], password: "15025844", starchips: 160, description: "A delicate elf that lacks in offense but has a terrific defense backed by mystical power." }, { id: 3, name: "Hitotsu-me Giant", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 4, atk: 1200, def: 1e3, stars: ["Moon", "Mars"], password: "76184692", starchips: 70, description: "A one-eyed behemoth with thick, powerful arms made for delivering punishing blows." }, { id: 4, name: "Baby Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 3, atk: 1200, def: 700, stars: ["Uranus", "Sun"], password: "88819587", starchips: 999999, description: "Much more than just a child, this dragon is gifted with untapped power." }, { id: 5, name: "Ryu-kishin", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1e3, def: 500, stars: ["Saturn", "Sun"], password: "15303296", starchips: 30, description: "A very elusive creature that looks like a harmless statue until it attacks." }, { id: 6, name: "Feral Imp", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1300, def: 1400, stars: ["Moon", "Jupiter"], password: "41392891", starchips: 140, description: "A playful little imp that lurks in the dark, waiting to attack an unwary enemy." }, { id: 7, name: "Winged Dragon #1", kind: "monster", type: "Dragon", attribute: "Wind", level: 4, atk: 1400, def: 1200, stars: ["Saturn", "Moon"], password: "87796900", starchips: 999999, description: "A dragon commonly found guarding mountain fortresses. Its signature attack is a sweeping dive from out of the blue." }, { id: 8, name: "Mushroom Man", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 800, def: 600, stars: ["Jupiter", "Sun"], password: "14181608", starchips: 30, description: "Found in moist areas, this monster launches poison spores against its enemies." }, { id: 9, name: "Shadow Specter", kind: "monster", type: "Zombie", attribute: "Dark", level: 1, atk: 500, def: 200, stars: ["Moon", "Saturn"], password: "40575313", starchips: 15, description: "Ghostly beast that appears in the wasteland and is particularly troublesome when faced in large numbers." }, { id: 10, name: "Blackland Fire Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 4, atk: 1500, def: 800, stars: ["Mercury", "Moon"], password: "87564352", starchips: 80, description: "A dragon that dwells in the depths of darkness. Its defensive capability suffers from its poor eyesight." }, { id: 11, name: "Sword Arm of Dragon", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 6, atk: 1750, def: 2030, stars: ["Uranus", "Moon"], password: "13069066", starchips: 1e3, description: "With a body covered in sword-like thorns, nothing dares stand in the way of this monster when it charges." }, { id: 12, name: "Swamp Battleguard", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 1800, def: 1500, stars: ["Mercury", "Mars"], password: "40453765", starchips: 290, description: "This creature is armed with a spiked club that can destroy almost anything in its path. Rumored to have a brother that is just as destructive." }, { id: 13, name: "Tyhone", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1200, def: 1400, stars: ["Saturn", "Venus"], password: "72842870", starchips: 120, description: "Capable of firing cannonballs from its mouth for long-range attacks against enemies." }, { id: 14, name: "Battle Steer", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 5, atk: 1800, def: 1300, stars: ["Moon", "Uranus"], password: "18246479", starchips: 230, description: "A bull monster often found in the woods. Charges enemy monsters with a pair of razor-sharp horns." }, { id: 15, name: "Flame Swordsman", kind: "monster", type: "Warrior", attribute: "Fire", level: 5, atk: 1800, def: 1600, stars: ["Mars", "Sun"], password: "45231177", starchips: 320, description: "A fighter gifted with the power of fire. Attacks enemies with a sword that launches flames." }, { id: 16, name: "Time Wizard", kind: "monster", type: "Spellcaster", attribute: "Light", level: 2, atk: 500, def: 400, stars: ["Venus", "Sun"], password: "71625222", starchips: 999999, description: "A sorcerer capable of bending time to his will. Though not powerful at first glance, appearances can be deceiving." }, { id: 17, name: "Right Leg of the Forbidden One", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 1, atk: 200, def: 300, stars: ["Mercury", "Jupiter"], password: "8124921", starchips: 999999, description: "A forbidden limb sealed by magic. Whoever breaks this seal will know infinite power. Only one card of this type may be included in a deck." }, { id: 18, name: "Left Leg of the Forbidden One", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 1, atk: 200, def: 300, stars: ["Mercury", "Saturn"], password: "44519536", starchips: 999999, description: "A forbidden limb sealed by magic. Whoever breaks this seal will know infinite power. Only one card of this type may be included in a deck." }, { id: 19, name: "Right Arm of the Forbidden One", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 1, atk: 200, def: 300, stars: ["Mercury", "Uranus"], password: "70903634", starchips: 999999, description: "A forbidden limb sealed by magic. Whoever breaks this seal will know infinite power. Only one card of this type may be included in a deck." }, { id: 20, name: "Left Arm of the Forbidden One", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 1, atk: 200, def: 300, stars: ["Mercury", "Pluto"], password: "7902349", starchips: 999999, description: "A forbidden limb sealed by magic. Whoever breaks this seal will know infinite power. Only one card of this type may be included in a deck." }, { id: 21, name: "Exodia the Forbidden", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 3, atk: 1e3, def: 1e3, stars: ["Mercury", "Neptune"], password: "33396948", starchips: 999999, description: "Once combined with arms and legs, this monster is freed from its magical chains. Only one card of this type may be included in a deck." }, { id: 22, name: "Summoned Skull", kind: "monster", type: "Fiend", attribute: "Dark", level: 6, atk: 2500, def: 1200, stars: ["Moon", "Pluto"], password: "70781052", starchips: 999999, description: "An entity with dark powers for confusing the enemy. Among the FIEND class of monsters, this is a pretty rare card." }, { id: 23, name: "The Wicked Worm Beast", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 1400, def: 700, stars: ["Uranus", "Venus"], password: "6285791", starchips: 60, description: "A monster worm created by the powers of darkness. It suddenly appears from under the ground to attack its enemies." }, { id: 24, name: "Skull Servant", kind: "monster", type: "Zombie", attribute: "Dark", level: 1, atk: 300, def: 200, stars: ["Moon", "Neptune"], password: "32274490", starchips: 10, description: "A skeletal ghost that isn't strong but can mean trouble in large numbers." }, { id: 25, name: "Horn Imp", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1300, def: 1e3, stars: ["Moon", "Mercury"], password: "69669405", starchips: 80, description: "A small imp that dwells in the dark. Its single horn makes it a formidable opponent." }, { id: 26, name: "Battle Ox", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 4, atk: 1700, def: 1e3, stars: ["Jupiter", "Moon"], password: "5053103", starchips: 999999, description: "A monster with tremendous power. Destroys enemies with a swing of its axe." }, { id: 27, name: "Beaver Warrior", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 4, atk: 1200, def: 1500, stars: ["Jupiter", "Venus"], password: "32452818", starchips: 140, description: "What this creature lacks in size, it makes up for in defense when battling in the meadow." }, { id: 28, name: "Rock Ogre Grotto #1", kind: "monster", type: "Rock", attribute: "Earth", level: 3, atk: 800, def: 1200, stars: ["Uranus", "Mercury"], password: "68846917", starchips: 999999, description: "Protected by a solid body of rock, this creature throws a bone-shattering punch." }, { id: 29, name: "Mountain Warrior", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 3, atk: 600, def: 1e3, stars: ["Uranus", "Mars"], password: "4931562", starchips: 35, description: "A solid warrior that can move swiftly over rough terrain." }, { id: 30, name: "Zombie Warrior", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1200, def: 900, stars: ["Moon", "Mars"], password: "31339260", starchips: 60, description: "A deceptively fragile-looking skeleton warrior that is known for its swift and precise attacks." }, { id: 31, name: "Koumori Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 4, atk: 1500, def: 1200, stars: ["Moon", "Jupiter"], password: "67724379", starchips: 140, description: "A vicious, fire-breathing dragon whose wicked flames corrupt the souls of its victims." }, { id: 32, name: "Two-headed King Rex", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 4, atk: 1600, def: 1200, stars: ["Uranus", "Neptune"], password: "94119974", starchips: 160, description: "An unusual and rarely seen two-headed dragon." }, { id: 33, name: "Judge Man", kind: "monster", type: "Warrior", attribute: "Earth", level: 6, atk: 2200, def: 1500, stars: ["Sun", "Saturn"], password: "30113682", starchips: 1e3, description: "For this club-wielding warrior, there is no other outcome to battle than victory or defeat." }, { id: 34, name: "Saggi the Dark Clown", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 3, atk: 600, def: 1500, stars: ["Mercury", "Moon"], password: "66602787", starchips: 60, description: "This clown appears out of nowhere and executes some very strange moves to avoid enemy attacks." }, { id: 35, name: "Dark Magician", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 7, atk: 2500, def: 2100, stars: ["Mercury", "Mars"], password: "46986414", starchips: 999999, description: "The ultimate wizard in terms of attack and defense." }, { id: 36, name: "The Snake Hair", kind: "monster", type: "Zombie", attribute: "Dark", level: 4, atk: 1500, def: 1200, stars: ["Moon", "Saturn"], password: "29491031", starchips: 140, description: "A monster with the head of a poisonus snake. One look will turn an unwary opponent to stone." }, { id: 37, name: "Gaia the Dragon Champion", kind: "monster", type: "Dragon", attribute: "Wind", level: 7, atk: 2600, def: 2100, stars: ["Saturn", "Mercury"], password: "66889139", starchips: 999999, description: "A warrior's prowess combines with a dragon's speed to create a powerful offensive force." }, { id: 38, name: "Gaia the Fierce Knight", kind: "monster", type: "Warrior", attribute: "Earth", level: 7, atk: 2300, def: 2100, stars: ["Mercury", "Jupiter"], password: "6368038", starchips: 999999, description: "A knight mounted on a horse that travels faster than the wind. His battle charge is a force to be reckoned with." }, { id: 39, name: "Curse of Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 5, atk: 2e3, def: 1500, stars: ["Saturn", "Pluto"], password: "28279543", starchips: 999999, description: "A wicked dragon that taps dark forces to execute a powerful attack." }, { id: 40, name: "Dragon Piper", kind: "monster", type: "Pyro", attribute: "Fire", level: 3, atk: 200, def: 1800, stars: ["Mars", "Moon"], password: "55763552", starchips: 55, description: "A jar carved with strange patterns. It has a particularly high defense factor." }, { id: 41, name: "Celtic Guardian", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1400, def: 1200, stars: ["Sun", "Uranus"], password: "91152256", starchips: 120, description: "An elf, who learned to wield a sword, baffles enemies with lightning-swift attacks." }, { id: 42, name: "Illusionist Faceless Mage", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 5, atk: 1200, def: 2200, stars: ["Venus", "Mars"], password: "28546905", starchips: 320, description: "Manipulates enemy attacks with the power of illusion. A very rare card." }, { id: 43, name: "Karbonala Warrior", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1500, def: 1200, stars: ["Uranus", "Jupiter"], password: "54541900", starchips: 140, description: "A very average-looking fighter with an unusually high attack factor." }, { id: 44, name: "Rogue Doll", kind: "monster", type: "Spellcaster", attribute: "Light", level: 4, atk: 1600, def: 1e3, stars: ["Sun", "Pluto"], password: "91939608", starchips: 120, description: "A unique doll gifted with mystical power. Particularly powerful when attacking against dark forces." }, { id: 45, name: "Oscillo Hero #2", kind: "monster", type: "Thunder", attribute: "Light", level: 3, atk: 1e3, def: 500, stars: ["Pluto", "Sun"], password: "27324313", starchips: 30, description: "Attacks its enemies with thunder." }, { id: 46, name: "Griffore", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1200, def: 1500, stars: ["Jupiter", "Mercury"], password: "53829412", starchips: 140, description: "This creature's tough hide deflects just about any attack." }, { id: 47, name: "Torike", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 1200, def: 600, stars: ["Uranus", "Sun"], password: "80813021", starchips: 45, description: "Not as tough as it looks in terms of defense. This monster's sharp horn gives it an edge when attacking." }, { id: 48, name: "Sangan", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1e3, def: 600, stars: ["Moon", "Uranus"], password: "26202165", starchips: 35, description: "A compact, three-eyed monster that is dangerous when faced in the dark." }, { id: 49, name: "Big Insect", kind: "monster", type: "Insect", attribute: "Earth", level: 4, atk: 1200, def: 1500, stars: ["Jupiter", "Uranus"], password: "53606874", starchips: 140, description: "A giant ant that dwells in the jungle. Powerful in terms of both ATK and DEF factors." }, { id: 50, name: "Basic Insect", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 500, def: 700, stars: ["Jupiter", "Pluto"], password: "89091579", starchips: 25, description: "Usually found travelling in swarms, this creature's ideal environment is the forest." }, { id: 51, name: "Armored Lizard", kind: "monster", type: "Reptile", attribute: "Earth", level: 4, atk: 1500, def: 1200, stars: ["Neptune", "Sun"], password: "15480588", starchips: 999999, description: "A lizard with a very tough hide and a very vicious bite." }, { id: 52, name: "Hercules Beetle", kind: "monster", type: "Insect", attribute: "Earth", level: 5, atk: 1500, def: 2e3, stars: ["Jupiter", "Neptune"], password: "52584282", starchips: 999999, description: "A massive beetle with a tough hide and a dangerous horn." }, { id: 53, name: "Killer Needle", kind: "monster", type: "Insect", attribute: "Wind", level: 4, atk: 1200, def: 1e3, stars: ["Jupiter", "Sun"], password: "88979991", starchips: 70, description: "A huge bee with exceptional strength. Particularly dangerous when a swarm is encountered." }, { id: 54, name: "Gokibore", kind: "monster", type: "Insect", attribute: "Earth", level: 4, atk: 1200, def: 1400, stars: ["Jupiter", "Moon"], password: "15367030", starchips: 999999, description: "A large, spherical roach that attacks its enemies by rolling over them. Its tough defense makes it a formidable foe." }, { id: 55, name: "Giant Flea", kind: "monster", type: "Insect", attribute: "Earth", level: 4, atk: 1500, def: 1200, stars: ["Jupiter", "Venus"], password: "41762634", starchips: 140, description: "A giant blood-sucking flea that's devastating when attacking." }, { id: 56, name: "Larvae Moth", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 500, def: 400, stars: ["Jupiter", "Mercury"], password: "87756343", starchips: 999999, description: "Not much in its larval form, this creature is a force to be reckoned with when it grows to become a colossal moth." }, { id: 57, name: "Great Moth", kind: "monster", type: "Insect", attribute: "Earth", level: 8, atk: 2600, def: 2500, stars: ["Jupiter", "Uranus"], password: "14141448", starchips: 999999, description: "A powerful creature of the forest, this huge moth attacks its enemies by spreading poison dust with its wings." }, { id: 58, name: "Kuriboh", kind: "monster", type: "Fiend", attribute: "Dark", level: 1, atk: 300, def: 200, stars: ["Mercury", "Saturn"], password: "40640057", starchips: 10, description: "By itself, this small creature may not seem like much. But in the dark, it attacks in numbers as a formidable force." }, { id: 59, name: "Mammoth Graveyard", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 3, atk: 1200, def: 800, stars: ["Mercury", "Pluto"], password: "40374923", starchips: 55, description: "A mammoth that protects the gravesite of its pack. It's absolutely merciless when facing graverobbers." }, { id: 60, name: "Great White", kind: "monster", type: "Fish", attribute: "Water", level: 4, atk: 1600, def: 800, stars: ["Neptune", "Moon"], password: "13429800", starchips: 999999, description: "A giant white shark with razor-sharp teeth." }, { id: 61, name: "Wolf", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 1200, def: 800, stars: ["Jupiter", "Pluto"], password: "49417509", starchips: 55, description: "A rarely seen wolf with a powerful nose for catching the scent of an enemy." }, { id: 62, name: "Harpie Lady", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1300, def: 1400, stars: ["Saturn", "Neptune"], password: "76812113", starchips: 999999, description: "A human-shaped animal with wings. Beautiful to watch, but lethal when engaged in battle." }, { id: 63, name: "Harpie Lady Sisters", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 6, atk: 1950, def: 2100, stars: ["Saturn", "Mars"], password: "12206212", starchips: 999999, description: "Three fierce sisters who relentlessly attack as a team." }, { id: 64, name: "Tiger Axe", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 4, atk: 1300, def: 1100, stars: ["Jupiter", "Neptune"], password: "49791927", starchips: 999999, description: "A fast and powerful axe-wielding beast warrior." }, { id: 65, name: "Silver Fang", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 1200, def: 800, stars: ["Jupiter", "Sun"], password: "90357090", starchips: 55, description: "A snow wolf that's beautiful to the eye but absolutely vicious in battle." }, { id: 66, name: "Kojikocy", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1500, def: 1200, stars: ["Uranus", "Moon"], password: "1184620", starchips: 140, description: "A man-hunter with powerful arms that can crush boulders." }, { id: 67, name: "Perfectly Ultimate Great Moth", kind: "monster", type: "Insect", attribute: "Earth", level: 8, atk: 3500, def: 3e3, stars: ["Jupiter", "Moon"], password: "48579379", starchips: 999999, description: "The final incarnation of the ultimate insect, the Great Moth!" }, { id: 68, name: "Garoozis", kind: "monster", type: "Beast-Warrior", attribute: "Fire", level: 5, atk: 1800, def: 1500, stars: ["Mars", "Venus"], password: "14977074", starchips: 290, description: "An axe-swinging beast warrior with the head of a dragon." }, { id: 69, name: "Thousand Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 7, atk: 2400, def: 2e3, stars: ["Mars", "Mercury"], password: "41462083", starchips: 999999, description: "A dragon that has grown and developed over a thousand years." }, { id: 70, name: "Fiend Kraken", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1200, def: 1400, stars: ["Neptune", "Venus"], password: "77456781", starchips: 120, description: "A massive squid that suddenly appears from the depths of the sea to attack unwary enemies." }, { id: 71, name: "Jellyfish", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1200, def: 1500, stars: ["Neptune", "Mercury"], password: "14851496", starchips: 140, description: "An almost invisible, semi-transparent jellyfish that drifts in the sea." }, { id: 72, name: "Cocoon of Evolution", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 0, def: 2e3, stars: ["Jupiter", "Venus"], password: "40240595", starchips: 999999, description: "This creature is capable of instantly evolving larvae into adults." }, { id: 73, name: "Kairyu-shin", kind: "monster", type: "Sea Serpent", attribute: "Water", level: 5, atk: 1800, def: 1500, stars: ["Neptune", "Mars"], password: "76634149", starchips: 290, description: `A sea dragon that's referred to as the "King of the Ocean". It attacks its enemies with huge tidal waves.` }, { id: 74, name: "Giant Soldier of Stone", kind: "monster", type: "Rock", attribute: "Earth", level: 3, atk: 1300, def: 2e3, stars: ["Uranus", "Venus"], password: "13039848", starchips: 290, description: "A giant warrior made of stone. A punch from this creature has earth-shaking results." }, { id: 75, name: "Man-eating Plant", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 800, def: 600, stars: ["Mercury", "Jupiter"], password: "49127943", starchips: 30, description: "A meat-eating plant that is attractive to the eye but dangerous when approached." }, { id: 76, name: "Krokodilus", kind: "monster", type: "Reptile", attribute: "Water", level: 4, atk: 1100, def: 1200, stars: ["Neptune", "Jupiter"], password: "76512652", starchips: 80, description: "A vicious crocodile with intelligence. Hard scales form a natural armor for this creature." }, { id: 77, name: "Grappler", kind: "monster", type: "Reptile", attribute: "Water", level: 4, atk: 1300, def: 1200, stars: ["Neptune", "Saturn"], password: "2906250", starchips: 100, description: "A devious snake with a thick body that wraps around an enemy monster and squeezes the life out of it." }, { id: 78, name: "Axe Raider", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1700, def: 1150, stars: ["Uranus", "Mercury"], password: "48305365", starchips: 160, description: "An axe-wielding monster of tremendous strength and agility." }, { id: 79, name: "Megazowler", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 6, atk: 1800, def: 2e3, stars: ["Uranus", "Neptune"], password: "75390004", starchips: 500, description: "Nothing stands in the way of this spike-covered dinosaur." }, { id: 80, name: "Uraby", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 4, atk: 1500, def: 800, stars: ["Uranus", "Mars"], password: "1784619", starchips: 80, description: "Fast on its feet, this dinosaur rips enemies to shreds with its sharp claws." }, { id: 81, name: "Crawling Dragon #2", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 4, atk: 1600, def: 1200, stars: ["Moon", "Pluto"], password: "38289717", starchips: 160, description: "A powerful dragon with teeth that can grind almost anything to dust." }, { id: 82, name: "Red-eyes B. Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 7, atk: 2400, def: 2e3, stars: ["Moon", "Neptune"], password: "74677422", starchips: 999999, description: "A very rare card with a high-level ATK factor." }, { id: 83, name: "Castle of Dark Illusions", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 920, def: 1930, stars: ["Mercury", "Uranus"], password: "62121", starchips: 160, description: "A creature that can generate darkness to envelop all that exists around it." }, { id: 84, name: "Reaper of the Cards", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 1380, def: 1930, stars: ["Moon", "Pluto"], password: "33066139", starchips: 290, description: "This monster boasts a strong defense and a massive scythe that cuts through almost anything." }, { id: 85, name: "King of Yamimakai", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 2e3, def: 1530, stars: ["Moon", "Pluto"], password: "69455834", starchips: 350, description: "Wields the power of darkness to destroy its enemies." }, { id: 86, name: "Barox", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 1380, def: 1530, stars: ["Jupiter", "Mercury"], password: "6840573", starchips: 180, description: "This creature flies through the dark, attacking its enemies with its long, hairy arms." }, { id: 87, name: "Dark Chimera", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 1610, def: 1460, stars: ["Mercury", "Neptune"], password: "32344688", starchips: 200, description: "A fire-breathing monster that dwells in the netherworld." }, { id: 88, name: "Metal Guardian", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 1150, def: 2150, stars: ["Moon", "Mercury"], password: "68339286", starchips: 290, description: "A fiend guarding the treasures of the netherworld. Its defense is particularly high in a dark environment." }, { id: 89, name: "Catapult Turtle", kind: "monster", type: "Aqua", attribute: "Water", level: 5, atk: 1e3, def: 2e3, stars: ["Neptune", "Sun"], password: "95727991", starchips: 200, description: "Well-protected by its shell, this monster flings projectiles from its catapult." }, { id: 90, name: "Gyakutenno Megami", kind: "monster", type: "Fairy", attribute: "Light", level: 6, atk: 1800, def: 2e3, stars: ["Sun", "Neptune"], password: "31122090", starchips: 500, description: "Uses her mystical power to protect the weak and provide spiritual support." }, { id: 91, name: "Mystic Horseman", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1300, def: 1550, stars: ["Jupiter", "Uranus"], password: "68516705", starchips: 999999, description: "Half man and half horse, this monster is known for its extreme speed." }, { id: 92, name: "Rabid Horseman", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 6, atk: 2e3, def: 1700, stars: ["Jupiter", "Pluto"], password: "94905343", starchips: 999999, description: "A powerful and unstoppable combination of bull and horse." }, { id: 93, name: "Zanki", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 1500, def: 1700, stars: ["Uranus", "Jupiter"], password: "30090452", starchips: 260, description: "Prefers to face enemies one-on-one. His swiftly drawn blade delivers a quick and immediate finnish." }, { id: 94, name: "Crawling Dragon", kind: "monster", type: "Dragon", attribute: "Earth", level: 5, atk: 1600, def: 1400, stars: ["Uranus", "Sun"], password: "67494157", starchips: 200, description: "A weakened dragon that can no longer fly, but is still a formidable force to be reckoned with." }, { id: 95, name: "Crass Clown", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1350, def: 1400, stars: ["Venus", "Jupiter"], password: "93889755", starchips: 140, description: "A performer in the Dark Circus, this clown drains the strength of its enemies with strange dances." }, { id: 96, name: "Armored Zombie", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1500, def: 0, stars: ["Moon", "Pluto"], password: "20277860", starchips: 260, description: "A warrior raised from the beyond. Blindly swings a sharp blade with devastating force." }, { id: 97, name: "Dragon Zombie", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1600, def: 0, stars: ["Moon", "Pluto"], password: "66672569", starchips: 200, description: "A dragon revived by sorcery. Its breath is highly corrosive." }, { id: 98, name: "Clown Zombie", kind: "monster", type: "Zombie", attribute: "Dark", level: 2, atk: 1350, def: 0, stars: ["Moon", "Pluto"], password: "92667214", starchips: 140, description: "A clown revived by the powers of darkness. Its strange dance has sent many monsters to their ends." }, { id: 99, name: "Pumpking the King of Ghosts", kind: "monster", type: "Zombie", attribute: "Dark", level: 6, atk: 1800, def: 2e3, stars: ["Jupiter", "Neptune"], password: "29155212", starchips: 500, description: "This pumpkin king strikes at its enemies with its long tentacles." }, { id: 100, name: "Battle Warrior", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 700, def: 1e3, stars: ["Uranus", "Moon"], password: "55550921", starchips: 40, description: "A warrior that fights with his bare hands." }, { id: 101, name: "Wings of Wicked Flame", kind: "monster", type: "Pyro", attribute: "Fire", level: 2, atk: 700, def: 600, stars: ["Mars", "Saturn"], password: "92944626", starchips: 30, description: "Soaring over its enemies on wings of crimson fire, this monster attacks by blasting flames from its body." }, { id: 102, name: "Mask of Darkness", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 900, def: 400, stars: ["Mercury", "Moon"], password: "28933734", starchips: 30, description: "A shadow mask created by the hands of a dark mage." }, { id: 103, name: "Job-change Mirror", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 800, def: 1300, stars: ["Mercury", "Mars"], password: "55337339", starchips: 999999, description: "An indestructible, wicked mirror that blocks enemy attacks." }, { id: 104, name: "Curtain of the Dark Ones", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 2, atk: 600, def: 500, stars: ["Mercury", "Jupiter"], password: "22026707", starchips: 25, description: "A curtain woven by the hands of a sorcerer. It is said to enhance the power of magic- users." }, { id: 105, name: "Tomozaurus", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 2, atk: 500, def: 400, stars: ["Uranus", "Venus"], password: "46457856", starchips: 20, description: "A deceivingly small creature that is so vicious it attacks both friend and foe without discretion." }, { id: 106, name: "Spirit of the Winds", kind: "monster", type: "Spellcaster", attribute: "Wind", level: 5, atk: 1700, def: 1400, stars: ["Saturn", "Sun"], password: "54615781", starchips: 230, description: "A spirit of the wind that freely sails the skies. Known to generate storms when it's in a bad mood." }, { id: 107, name: "Kageningen", kind: "monster", type: "Warrior", attribute: "Dark", level: 2, atk: 800, def: 600, stars: ["Moon", "Mars"], password: "80600490", starchips: 30, description: "Uses both its physical and shadow forms to attack, making it a difficult creature to overcome." }, { id: 108, name: "Graveyard and the Hand of Invitation", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 700, def: 900, stars: ["Moon", "Pluto"], password: "27094595", starchips: 35, description: "A final resting place that enhances the power of the doomed and drains that of the living." }, { id: 109, name: "Goddess with the Third Eye", kind: "monster", type: "Fairy", attribute: "Light", level: 4, atk: 1200, def: 1e3, stars: ["Sun", "Venus"], password: "53493204", starchips: 70, description: "A goddess with an all-seeing eye that reveals all." }, { id: 110, name: "Hero of the East", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1100, def: 1e3, stars: ["Uranus", "Mercury"], password: "89987208", starchips: 60, description: "A samurai from the Far East armed with a razor-sharp sword." }, { id: 111, name: "Doma The Angel of Silence", kind: "monster", type: "Fairy", attribute: "Dark", level: 5, atk: 1600, def: 1400, stars: ["Mercury", "Saturn"], password: "16972957", starchips: 200, description: "This angel rules over the doomed and administers it when necessary." }, { id: 112, name: "That Which Feeds on Life", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1200, def: 1e3, stars: ["Mercury", "Uranus"], password: "52367652", starchips: 70, description: "A vile monster that fuels its power by draining the essence of life from its opponents." }, { id: 113, name: "Dark Gray", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 800, def: 900, stars: ["Jupiter", "Moon"], password: "9159938", starchips: 40, description: "Entirely gray, this beast has rarely been seen by mortal eyes." }, { id: 114, name: "White Magical Hat", kind: "monster", type: "Spellcaster", attribute: "Light", level: 3, atk: 1e3, def: 700, stars: ["Sun", "Mars"], password: "15150365", starchips: 40, description: "A gentleman thief that eludes the law despite the fact that he sticks out like a sore thumb with his silk hat and white cape." }, { id: 115, name: "Kamion Wizard", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 4, atk: 1300, def: 1100, stars: ["Mercury", "Pluto"], password: "41544074", starchips: 120, description: "A magic-user that controls chaos and wields a mighty sickle." }, { id: 116, name: "Nightmare Scorpion", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 900, def: 800, stars: ["Uranus", "Neptune"], password: "88643173", starchips: 40, description: "A very toxic creature that induces nightmares and attacks its victims with four poison- tipped stingers." }, { id: 117, name: "Spirit of the Books", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1400, def: 1200, stars: ["Saturn", "Moon"], password: "14037717", starchips: 120, description: "A spirit of the books with infinite knowledge and an endless variety of attack strategies." }, { id: 118, name: "Supporter in the Shadows", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1e3, def: 1e3, stars: ["Jupiter", "Venus"], password: "41422426", starchips: 55, description: "A cute elf that assists against enemies while remaining hidden from sight." }, { id: 119, name: "Trial of Nightmares", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1300, def: 900, stars: ["Moon", "Pluto"], password: "77827521", starchips: 70, description: "Passes judgment on enemies that are locked in coffins." }, { id: 120, name: "Dream Clown", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1200, def: 900, stars: ["Venus", "Saturn"], password: "13215230", starchips: 60, description: "The mysterious dance of this creature draws its enemies into eternal slumber." }, { id: 121, name: "Sleeping Lion", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 700, def: 1700, stars: ["Jupiter", "Sun"], password: "40200834", starchips: 120, description: "Frequently found sleeping, this monster is very dangerous when awakened." }, { id: 122, name: "Yamatano Dragon Scroll", kind: "monster", type: "Dragon", attribute: "Wind", level: 2, atk: 900, def: 300, stars: ["Saturn", "Venus"], password: "76704943", starchips: 25, description: "This dragon is conjured from a picture scroll to attack enemies. It has a pretty low defense factor." }, { id: 123, name: "Dark Plant", kind: "monster", type: "Plant", attribute: "Dark", level: 1, atk: 300, def: 400, stars: ["Moon", "Jupiter"], password: "13193642", starchips: 15, description: "A vicious flower raised from polluted soil and fertilized by dark forces." }, { id: 124, name: "Ancient Tool", kind: "monster", type: "Machine", attribute: "Dark", level: 5, atk: 1700, def: 1400, stars: ["Moon", "Saturn"], password: "49587396", starchips: 230, description: "An engine of destruction discovered in the ruins of an ancient civilization." }, { id: 125, name: "Faith Bird", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1500, def: 1100, stars: ["Sun", "Jupiter"], password: "75582395", starchips: 120, description: "A bird with a very long tail that attacks with a light that emanates from its entire being." }, { id: 126, name: "Orion the Battle King", kind: "monster", type: "Fairy", attribute: "Light", level: 5, atk: 1800, def: 1500, stars: ["Sun", "Saturn"], password: "2971090", starchips: 290, description: "A mysterious creature known as the king of warriors, but nobody has lived long enough to tell how it earned its reputation." }, { id: 127, name: "Ansatsu", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 1700, def: 1200, stars: ["Mercury", "Neptune"], password: "48365709", starchips: 180, description: "A silent and swift warrior specializing in sneak attack." }, { id: 128, name: "LaMoon", kind: "monster", type: "Spellcaster", attribute: "Light", level: 5, atk: 1200, def: 1700, stars: ["Sun", "Uranus"], password: "75850803", starchips: 180, description: "A sorcerer who lives on the moon and attacks opponents with the power of lunar light." }, { id: 129, name: "Nemuriko", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 3, atk: 800, def: 700, stars: ["Mercury", "Moon"], password: "90963488", starchips: 30, description: "A child-like creature that controls a sleep spirit to beckon enemies into eternal slumber." }, { id: 130, name: "Weather Control", kind: "monster", type: "Fairy", attribute: "Light", level: 2, atk: 600, def: 400, stars: ["Sun", "Pluto"], password: "37243151", starchips: 20, description: "This monster is capable of manipulating the weather. This power is the reason behind the changing climate of mountains." }, { id: 131, name: "Octoberser", kind: "monster", type: "Aqua", attribute: "Water", level: 5, atk: 1600, def: 1400, stars: ["Neptune", "Moon"], password: "74637266", starchips: 200, description: "A strange creature with the head of a fish and the tentacles of an octopus that attacks its enemies with spears." }, { id: 132, name: "The 13th Grave", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1200, def: 900, stars: ["Moon", "Pluto"], password: "32864", starchips: 60, description: "A zombie that suddenly appeared from plot #13 - supposedly an empty grave." }, { id: 133, name: "Charubin the Fire Knight", kind: "monster", type: "Pyro", attribute: "Fire", level: 3, atk: 1100, def: 800, stars: ["Mars", "Uranus"], password: "37421579", starchips: 50, description: "A warrior protected by a shell that can even deflect the heat of burning flames." }, { id: 134, name: "Mystical Capture Chain", kind: "monster", type: "Fairy", attribute: "Light", level: 2, atk: 700, def: 700, stars: ["Sun", "Neptune"], password: "63515678", starchips: 30, description: "A mystical chain that is believed capable of binding its enemies and preventing their attacks." }, { id: 135, name: "Fiend's Hand", kind: "monster", type: "Zombie", attribute: "Dark", level: 2, atk: 600, def: 600, stars: ["Moon", "Pluto"], password: "52800428", starchips: 25, description: "Long arms reach out from the Swamp of Chaos to drag in enemy creatures." }, { id: 136, name: "Witty Phantom", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1400, def: 1300, stars: ["Mercury", "Mars"], password: "36304921", starchips: 140, description: "Dressed in a night-black tuxedo, this creature presides over the doomed." }, { id: 137, name: "Mystery Hand", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 500, def: 500, stars: ["Moon", "Uranus"], password: "62793020", starchips: 20, description: "Twisting the fabric of reality, arms stretch out from another dimension to attack opponents." }, { id: 138, name: "Dragon Statue", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1100, def: 900, stars: ["Uranus", "Mars"], password: "9197735", starchips: 55, description: "A granite warrior with a dragon's soul wields a powerful sword against all enemies." }, { id: 139, name: "Blue-eyed Silver Zombie", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 900, def: 700, stars: ["Sun", "Pluto"], password: "35282433", starchips: 35, description: "A creature rumored to turn enemies into zombies with a strange ray that emanates from its eyes." }, { id: 140, name: "Toad Master", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 1e3, def: 1e3, stars: ["Neptune", "Venus"], password: "62671448", starchips: 55, description: "Thousands of years old, this frog wizard attacks enemies with an army of tadpoles." }, { id: 141, name: "Spiked Snail", kind: "monster", type: "Insect", attribute: "Dark", level: 3, atk: 700, def: 1300, stars: ["Moon", "Jupiter"], password: "98075147", starchips: 55, description: "Evolving from the powers of darkness, this snail has arms and legs that allow swift attacks against its enemies." }, { id: 142, name: "Flame Manipulator", kind: "monster", type: "Spellcaster", attribute: "Fire", level: 3, atk: 900, def: 1e3, stars: ["Mars", "Pluto"], password: "34460851", starchips: 50, description: 'Attacks enemies with fire-related spells, such as the "Sea of Flames" and the "Wall of Fire".' }, { id: 143, name: "Necrolancer the Timelord", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 3, atk: 800, def: 900, stars: ["Venus", "Uranus"], password: "61454890", starchips: 40, description: "The first in a line of golems that appears almost anywhere from within a dimensional ring." }, { id: 144, name: "Djinn the Watcher of the Wind", kind: "monster", type: "Spellcaster", attribute: "Wind", level: 3, atk: 700, def: 900, stars: ["Saturn", "Mercury"], password: "97843505", starchips: 35, description: "Controls the air currents to create violent winds and tornadoes to blow away its enemies." }, { id: 145, name: "The Bewitching Phantom Thief", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 2, atk: 700, def: 700, stars: ["Venus", "Pluto"], password: "24348204", starchips: 30, description: "A flashy, black-caped thief who wields a magic cane." }, { id: 146, name: "Temple of Skulls", kind: "monster", type: "Zombie", attribute: "Dark", level: 4, atk: 900, def: 1300, stars: ["Mercury", "Pluto"], password: "732302", starchips: 70, description: "A weird temple of skulls and bones that sucks the living essence of all those who dare approach it." }, { id: 147, name: "Monster Egg", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 600, def: 900, stars: ["Uranus", "Jupiter"], password: "36121917", starchips: 999999, description: "A warrior hidden within an egg that attacks enemies by flinging eggshells." }, { id: 148, name: "The Shadow Who Controls the Dark", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 800, def: 700, stars: ["Mercury", "Jupiter"], password: "63125616", starchips: 30, description: "A living shadow that dwells in the realm of darkness. It paralyzes its enemies to prevent attacks." }, { id: 149, name: "Lord of the Lamp", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1400, def: 1200, stars: ["Mercury", "Saturn"], password: "99510761", starchips: 120, description: "A giant that appears from a mystic lamp and follows the orders of the lamp's owner." }, { id: 150, name: "Akihiron", kind: "monster", type: "Aqua", attribute: "Water", level: 5, atk: 1700, def: 1400, stars: ["Neptune", "Jupiter"], password: "36904469", starchips: 230, description: "A mysterious creature that dwells below the sea." }, { id: 151, name: "Rhaimundos of the Red Sword", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1200, def: 1300, stars: ["Neptune", "Mars"], password: "62403074", starchips: 100, description: "A warrior armed with the Sword of Crimson Flames. Uses fire to bind the movement of its enemies." }, { id: 152, name: "The Melting Red Shadow", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 500, def: 700, stars: ["Moon", "Neptune"], password: "98898173", starchips: 25, description: "A creature that melts into the earth, melds with an opponent's shadow, and attacks from below." }, { id: 153, name: "Dokuroizo the Grim Reaper", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 900, def: 1200, stars: ["Moon", "Pluto"], password: "25882881", starchips: 60, description: "A living spirit that preys on the living essence of enemies." }, { id: 154, name: "Fire Reaper", kind: "monster", type: "Zombie", attribute: "Dark", level: 2, atk: 700, def: 500, stars: ["Mars", "Sun"], password: "53581214", starchips: 25, description: "A creature that deals out punishment with its flaming arrows." }, { id: 155, name: "Larvas", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 800, def: 1e3, stars: ["Jupiter", "Mercury"], password: "94675535", starchips: 45, description: "A fast-moving, bird-like creature that strangles an opposing monster with its long, thin arms." }, { id: 156, name: "Hard Armor", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 300, def: 1200, stars: ["Uranus", "Sun"], password: "20060230", starchips: 30, description: "A living suit of armor that attacks enemies with a bone-jarring tackle." }, { id: 157, name: "Firegrass", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 700, def: 600, stars: ["Mars", "Moon"], password: "53293545", starchips: 30, description: "A fire-breathing plant found growing near volcanoes." }, { id: 158, name: "Man Eater", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 800, def: 600, stars: ["Jupiter", "Uranus"], password: "93553943", starchips: 30, description: "Man-eating plant with poison feelers for attacking enemies." }, { id: 159, name: "Dig Beak", kind: "monster", type: "Beast", attribute: "Earth", level: 2, atk: 500, def: 800, stars: ["Jupiter", "Pluto"], password: "29948642", starchips: 30, description: "Coiling its serpent-like body, this creature spins and attacks with its snapping beak." }, { id: 160, name: "M-warrior #1", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1e3, def: 500, stars: ["Uranus", "Moon"], password: "56342351", starchips: 30, description: "Specializing in combination attacks, this warrior uses magnetism to block an enemy's escape." }, { id: 161, name: "M-warrior #2", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 500, def: 1e3, stars: ["Uranus", "Venus"], password: "92731455", starchips: 30, description: "Specializing in combination attacks, this warrior is equipped with a tough, magnetically coated armor." }, { id: 162, name: "Tainted Wisdom", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1250, def: 800, stars: ["Moon", "Mercury"], password: "28725004", starchips: 55, description: "A parasite brain that preys on the knowledge and intelligence of its opponents." }, { id: 163, name: "Lisark", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1300, def: 1300, stars: ["Saturn", "Pluto"], password: "55210709", starchips: 120, description: "An unusual creature with sapphire eyes that creates visions to confuse the enemy." }, { id: 164, name: "Lord of Zemia", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1300, def: 1e3, stars: ["Mercury", "Uranus"], password: "81618817", starchips: 80, description: "A vile entity that deceives enemies into walking a path of destruction." }, { id: 165, name: "The Judgement Hand", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1400, def: 700, stars: ["Sun", "Venus"], password: "28003512", starchips: 60, description: "The hand of final judgment is capable of intense attacks against the enemy." }, { id: 166, name: "Mysterious Puppeteer", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1e3, def: 1500, stars: ["Uranus", "Mercury"], password: "54098121", starchips: 100, description: "A puppet master that manipulates enemies during battle." }, { id: 167, name: "Ancient Jar", kind: "monster", type: "Rock", attribute: "Earth", level: 1, atk: 400, def: 200, stars: ["Uranus", "Neptune"], password: "81492226", starchips: 15, description: "A fragile jar from the past containing a mysterious creature." }, { id: 168, name: "Darkfire Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 4, atk: 1500, def: 1250, stars: ["Mars", "Venus"], password: "17881964", starchips: 140, description: "Scorching flames that wipe out enemies in the blink of an eye." }, { id: 169, name: "Dark King of the Abyss", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1200, def: 800, stars: ["Mercury", "Pluto"], password: "53375573", starchips: 55, description: "King of the netherworld. It's said that he once had the power to rule over the Dark." }, { id: 170, name: "Spirit of the Harp", kind: "monster", type: "Fairy", attribute: "Light", level: 4, atk: 800, def: 2e3, stars: ["Sun", "Mars"], password: "80770678", starchips: 160, description: "A spirit that soothes the soul with the music of its glorious harp." }, { id: 171, name: "Big Eye", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1200, def: 1e3, stars: ["Venus", "Neptune"], password: "16768387", starchips: 70, description: "This creature is covered with hypnotic eyes for mesmerizing its enemies." }, { id: 172, name: "Armaill", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 700, def: 1300, stars: ["Mars", "Mercury"], password: "53153481", starchips: 55, description: "A strange warrior who manipulates three fearsome blades with both hands and its tail." }, { id: 173, name: "Dark Prisoner", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 600, def: 1e3, stars: ["Mercury", "Neptune"], password: "89558090", starchips: 35, description: "This creature manipulates light to eliminate all traces of its appearance." }, { id: 174, name: "Hurricail", kind: "monster", type: "Spellcaster", attribute: "Wind", level: 2, atk: 900, def: 200, stars: ["Saturn", "Neptune"], password: "15042735", starchips: 25, description: "A twister that runs rampant in the wastelands, cutting its enemies with blades of wind." }, { id: 175, name: "Ancient Brain", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1e3, def: 700, stars: ["Mercury", "Moon"], password: "42431843", starchips: 40, description: "Exiled from reality, this creature is adept at fighting in the dark." }, { id: 176, name: "Fire Eye", kind: "monster", type: "Pyro", attribute: "Fire", level: 2, atk: 800, def: 600, stars: ["Mars", "Saturn"], password: "88435542", starchips: 30, description: "A winged eye enveloped in flames that attacks enemies with fire." }, { id: 177, name: "Monsturtle", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 800, def: 1e3, stars: ["Neptune", "Mercury"], password: "15820147", starchips: 45, description: "A vicious turtle with a spiked shell." }, { id: 178, name: "Claw Reacher", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1e3, def: 800, stars: ["Mercury", "Mars"], password: "41218256", starchips: 45, description: "Stretching arms and razor-sharp claws make this monster a formidable opponent." }, { id: 179, name: "Phantom Dewan", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 2, atk: 700, def: 600, stars: ["Mercury", "Jupiter"], password: "77603950", starchips: 30, description: "A wizard that freezes an enemy's movement with a single curse." }, { id: 180, name: "Arlownay", kind: "monster", type: "Plant", attribute: "Earth", level: 3, atk: 800, def: 1e3, stars: ["Jupiter", "Neptune"], password: "14708569", starchips: 45, description: "A maiden in the flower blossoms spreads poisonous pollen against opponents." }, { id: 181, name: "Dark Shade", kind: "monster", type: "Fiend", attribute: "Wind", level: 3, atk: 1e3, def: 1e3, stars: ["Saturn", "Mars"], password: "40196604", starchips: 55, description: "Emits a dazzling light from its crystal to blind its enemies." }, { id: 182, name: "Masked Clown", kind: "monster", type: "Warrior", attribute: "Dark", level: 2, atk: 500, def: 700, stars: ["Mercury", "Saturn"], password: "77581312", starchips: 25, description: "A dancing warrior that makes mincemeat out of opponents with a sharp scythe." }, { id: 183, name: "Lucky Trinket", kind: "monster", type: "Spellcaster", attribute: "Light", level: 2, atk: 600, def: 800, stars: ["Sun", "Jupiter"], password: "3985011", starchips: 30, description: "A thin and reedy creature protected by sacred power." }, { id: 184, name: "Genin", kind: "monster", type: "Spellcaster", attribute: "Light", level: 3, atk: 600, def: 900, stars: ["Venus", "Sun"], password: "49370026", starchips: 30, description: "Uses amazing sleight-of-hand to fool and destroy its enemies." }, { id: 185, name: "Eyearmor", kind: "monster", type: "Warrior", attribute: "Earth", level: 2, atk: 600, def: 500, stars: ["Uranus", "Mars"], password: "64511793", starchips: 25, description: "This warrior confuses and destroys enemies by adopting their images." }, { id: 186, name: "Fiend Refrection #2", kind: "monster", type: "Winged Beast", attribute: "Light", level: 4, atk: 1100, def: 1400, stars: ["Venus", "Mars"], password: "2863439", starchips: 100, description: "A bird-beast that summons reinforcements with a hand mirror." }, { id: 187, name: "Gate Deeg", kind: "monster", type: "Beast", attribute: "Dark", level: 3, atk: 700, def: 800, stars: ["Moon", "Mars"], password: "49258578", starchips: 30, description: "A creature with an abdominal portal used for summoning monsters from the netherworld." }, { id: 188, name: "Synchar", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 800, def: 900, stars: ["Jupiter", "Sun"], password: "75646173", starchips: 40, description: "An ugly creature with two heads and a mouth for blasting laser beams." }, { id: 189, name: "Fusionist", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 900, def: 700, stars: ["Jupiter", "Moon"], password: "1641882", starchips: 35, description: "A monstrous cat with wings and a long, striking tail." }, { id: 190, name: "Akakieisu", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 3, atk: 1e3, def: 800, stars: ["Mercury", "Uranus"], password: "38035986", starchips: 45, description: "A wizard whose incantations numb the senses of opposing monsters." }, { id: 191, name: "LaLa Li-oon", kind: "monster", type: "Thunder", attribute: "Wind", level: 2, atk: 600, def: 600, stars: ["Pluto", "Moon"], password: "9430387", starchips: 25, description: "Protected by thunder, this dangerous cloud attacks its enemies with acid rain." }, { id: 192, name: "Key Mace", kind: "monster", type: "Fairy", attribute: "Light", level: 1, atk: 400, def: 300, stars: ["Sun", "Saturn"], password: "1929294", starchips: 15, description: "A small angel whose cuteness melts the hearts of its enemies." }, { id: 193, name: "Turtle Tiger", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1e3, def: 1500, stars: ["Neptune", "Saturn"], password: "37313348", starchips: 100, description: "A tiger encased in a protective shell that attacks its enemies with its razor-sharp fangs." }, { id: 194, name: "Terra the Terrible", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1200, def: 1300, stars: ["Moon", "Jupiter"], password: "63308047", starchips: 100, description: "Know as a dweller of the swamps, this creature is a minion of the Dark forces." }, { id: 195, name: "Doron", kind: "monster", type: "Warrior", attribute: "Earth", level: 2, atk: 900, def: 500, stars: ["Neptune", "Moon"], password: "756652", starchips: 30, description: "An unpredictable creature that splits into two and attacks an enemy from opposite directions." }, { id: 196, name: "Arma Knight", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1e3, def: 1200, stars: ["Neptune", "Venus"], password: "36151751", starchips: 70, description: "An ammonite warrior that has protected the seas from the dawn of time." }, { id: 197, name: "Mech Mole Zombie", kind: "monster", type: "Zombie", attribute: "Dark", level: 2, atk: 500, def: 400, stars: ["Moon", "Saturn"], password: "63545455", starchips: 20, description: "A creature of the night that attacks enemies with its rocket-powered arms." }, { id: 198, name: "Happy Lover", kind: "monster", type: "Fairy", attribute: "Light", level: 2, atk: 800, def: 500, stars: ["Sun", "Uranus"], password: "99030164", starchips: 30, description: "A little angel that fires beams of happiness from the heart jewel on its forehead." }, { id: 199, name: "Penguin Knight", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 900, def: 800, stars: ["Uranus", "Mercury"], password: "36039163", starchips: 40, description: "A penguin-like creature that slides on its belly to deliver a blow with its outstretched sword." }, { id: 200, name: "Petit Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 2, atk: 600, def: 700, stars: ["Saturn", "Sun"], password: "75356564", starchips: 30, description: "A very small dragon known for its vicious attacks." }, { id: 201, name: "Frenzied Panda", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1200, def: 1e3, stars: ["Jupiter", "Venus"], password: "98818516", starchips: 70, description: "A savage beast that carries a big bamboo stick for beating down its enemies." }, { id: 202, name: "Air Marmot of Nefariousness", kind: "monster", type: "Beast", attribute: "Earth", level: 2, atk: 400, def: 600, stars: ["Moon", "Uranus"], password: "75889523", starchips: 20, description: "A horned beaver with wings that throws high-velocity acorns from the sky with uncanny accuracy." }, { id: 203, name: "Phantom Ghost", kind: "monster", type: "Zombie", attribute: "Dark", level: 2, atk: 600, def: 800, stars: ["Moon", "Pluto"], password: "61201220", starchips: 30, description: "Malicious spirits that walk the world of the living, unable to find their final resting place." }, { id: 204, name: "Mabarrel", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 1700, def: 1400, stars: ["Moon", "Neptune"], password: "98795934", starchips: 230, description: "A cannon-like monster that rapidly fires eyeballs at the enemy." }, { id: 205, name: "Dorover", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 900, def: 800, stars: ["Neptune", "Sun"], password: "24194033", starchips: 40, description: "An ugly, melting creature that breathes out poison gas." }, { id: 206, name: "Twin Long Rods #1", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 900, def: 700, stars: ["Moon", "Mercury"], password: "60589682", starchips: 35, description: "This creature swings its whip-like arms for mid-range attacks against enemies." }, { id: 207, name: "Droll Bird", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 2, atk: 600, def: 500, stars: ["Saturn", "Moon"], password: "97973387", starchips: 25, description: "With a battle cry that curdles the blood of its opponent, this creature attacks with its massive beak." }, { id: 208, name: "Petit Angel", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 600, def: 900, stars: ["Sun", "Pluto"], password: "38142739", starchips: 30, description: "A quick-moving and tiny angel that's very difficult to hit." }, { id: 209, name: "Winged Cleaver", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 700, def: 700, stars: ["Jupiter", "Mercury"], password: "39175982", starchips: 30, description: "This creature attacks by swinging around its sickle-like arms." }, { id: 210, name: "Hinotama Soul", kind: "monster", type: "Pyro", attribute: "Fire", level: 2, atk: 600, def: 500, stars: ["Mars", "Uranus"], password: "96851799", starchips: 25, description: "An intensely hot flame creature that rams anything that stands in its way." }, { id: 211, name: "Kaminarikozou", kind: "monster", type: "Thunder", attribute: "Wind", level: 2, atk: 700, def: 600, stars: ["Pluto", "Venus"], password: "15510988", starchips: 30, description: "This creature stores lightning within its body to deliver electrifying attacks." }, { id: 212, name: "Meotoko", kind: "monster", type: "Beast", attribute: "Earth", level: 2, atk: 700, def: 600, stars: ["Moon", "Mars"], password: "53832650", starchips: 30, description: "A huge monster with a single eye that fires an intence beam." }, { id: 213, name: "Aqua Madoor", kind: "monster", type: "Spellcaster", attribute: "Water", level: 4, atk: 1200, def: 2e3, stars: ["Neptune", "Mercury"], password: "85639257", starchips: 260, description: "A wizard of the waters that conjures a liquid wall to crush any enemies that oppose him." }, { id: 214, name: "Kagemusha of the Blue Flame", kind: "monster", type: "Warrior", attribute: "Earth", level: 2, atk: 800, def: 400, stars: ["Mars", "Sun"], password: "15401633", starchips: 25, description: "Serves as a double for the ruler of the Blue Flame. A master swordsman that wields a fine blade." }, { id: 215, name: "Flame Ghost", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1e3, def: 800, stars: ["Mars", "Pluto"], password: "58528964", starchips: 45, description: "A fiery spirit that burns anything in its path." }, { id: 216, name: "Dryad", kind: "monster", type: "Spellcaster", attribute: "Earth", level: 4, atk: 1200, def: 1400, stars: ["Jupiter", "Uranus"], password: "84916669", starchips: 120, description: "A spirit of the forest protected by the surrounding plant life." }, { id: 217, name: "B. Skull Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 9, atk: 3200, def: 2500, stars: ["Moon", "Jupiter"], password: "11901678", starchips: 999999, description: "A very rare creature created from the fusion of an uncommon beast and a vicious dragon." }, { id: 218, name: "Two-mouth Darkruler", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 3, atk: 900, def: 700, stars: ["Moon", "Saturn"], password: "57305373", starchips: 35, description: "A dinosaur with two crushing jaws. Stores electricity in its horn and releases high voltage bolts from the mouth on its back." }, { id: 219, name: "Solitude", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 3, atk: 1050, def: 1e3, stars: ["Moon", "Uranus"], password: "84794011", starchips: 55, description: "A beast-warrior that swings a massive scythe that draws on the spirit of its enemies to deliver devastating blows." }, { id: 220, name: "Masked Sorcerer", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 4, atk: 900, def: 1400, stars: ["Mercury", "Neptune"], password: "10189126", starchips: 80, description: "A mysterious wizard whose face remains forever hidden behind a strange mask." }, { id: 221, name: "Kumootoko", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 700, def: 1400, stars: ["Jupiter", "Pluto"], password: "56283725", starchips: 60, description: "A massive, intelligent spider that traps its enemies with webbing." }, { id: 222, name: "Midnight Fiend", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 800, def: 600, stars: ["Moon", "Neptune"], password: "83678433", starchips: 30, description: "A winged creature rumored to appear at midnight." }, { id: 223, name: "Roaring Ocean Snake", kind: "monster", type: "Aqua", attribute: "Water", level: 6, atk: 2100, def: 1800, stars: ["Neptune", "Mars"], password: "19066538", starchips: 550, description: "A massive sea serpent that creates tidal waves to wipe out its enemies." }, { id: 224, name: "Trap Master", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 500, def: 1100, stars: ["Mercury", "Moon"], password: "46461247", starchips: 35, description: "A warrior that excels in laying traps such as a bottomless pit, for eternally ensnaring opponents." }, { id: 225, name: "Fiend Sword", kind: "monster", type: "Warrior", attribute: "Dark", level: 4, atk: 1400, def: 800, stars: ["Moon", "Mercury"], password: "22855882", starchips: 70, description: "Few have escaped the curse of this creature. Those that have done so have gained untold power." }, { id: 226, name: "Skull Stalker", kind: "monster", type: "Warrior", attribute: "Dark", level: 3, atk: 900, def: 800, stars: ["Moon", "Mars"], password: "54844990", starchips: 40, description: "Swift and vicious, this monster grabs its victim with its pincers and attacks the captive with its poison stinger." }, { id: 227, name: "Hitodenchak", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 600, def: 700, stars: ["Neptune", "Mars"], password: "46718686", starchips: 30, description: "A vicious starfish that spits acid to melt away its enemies." }, { id: 228, name: "Wood Remains", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1e3, def: 900, stars: ["Jupiter", "Neptune"], password: "17733394", starchips: 50, description: "A zombie that rose from the remains of the woodland ruler." }, { id: 229, name: "Hourglass of Life", kind: "monster", type: "Fairy", attribute: "Light", level: 2, atk: 700, def: 600, stars: ["Sun", "Neptune"], password: "8783685", starchips: 30, description: "A creature that allows power to be gained at the cost of life." }, { id: 230, name: "Rare Fish", kind: "monster", type: "Fish", attribute: "Water", level: 4, atk: 1500, def: 1200, stars: ["Neptune", "Jupiter"], password: "80516007", starchips: 140, description: "An unusual and ferocious fish with the head of a beast." }, { id: 231, name: "Wood Clown", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 800, def: 1200, stars: ["Mercury", "Mars"], password: "17511156", starchips: 55, description: "An unpleasantly smiling creature that wields a scythe to avoid enemy blows." }, { id: 232, name: "Madjinn Gunn", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 600, def: 800, stars: ["Moon", "Jupiter"], password: "43905751", starchips: 30, description: "A living weapon that fires projectiles from its mouth." }, { id: 233, name: "Dark Titan of Terror", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1300, def: 1100, stars: ["Mercury", "Jupiter"], password: "89494469", starchips: 120, description: "A spirit said to dwell in the world of dreams. Attacks enemies in their sleep." }, { id: 234, name: "Beautiful Headhuntress", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1600, def: 800, stars: ["Mercury", "Saturn"], password: "16899564", starchips: 120, description: "A lovely swordmaster with some very agile moves." }, { id: 235, name: "Wodan the Resident of the Forest", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 900, def: 1200, stars: ["Jupiter", "Sun"], password: "42883273", starchips: 999999, description: "A warrior that has long resided in the forest and enjoys the protection of Mother Nature." }, { id: 236, name: "Guardian of the Labyrinth", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1e3, def: 1200, stars: ["Pluto", "Mercury"], password: "89272878", starchips: 70, description: "A warrior that guards the entrance to the netherworld." }, { id: 237, name: "Haniwa", kind: "monster", type: "Rock", attribute: "Earth", level: 2, atk: 500, def: 500, stars: ["Uranus", "Jupiter"], password: "84285623", starchips: 20, description: "An earthen doll that protects the treasure in the tombs of ancient kings." }, { id: 238, name: "Yashinoki", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 800, def: 600, stars: ["Jupiter", "Moon"], password: "41061625", starchips: 30, description: "A palm tree with a will of its own that attacks enemies by flinging coconuts." }, { id: 239, name: "Vishwar Randi", kind: "monster", type: "Warrior", attribute: "Dark", level: 3, atk: 900, def: 700, stars: ["Mercury", "Uranus"], password: "78556320", starchips: 35, description: "A woman warrior that serves the forces of darkness." }, { id: 240, name: "The Drdek", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 700, def: 800, stars: ["Moon", "Saturn"], password: "8944575", starchips: 30, description: "An eyeball creature with legs for jumping high and delivering finishing blows with its sharp claws." }, { id: 241, name: "Dark Assailant", kind: "monster", type: "Zombie", attribute: "Dark", level: 4, atk: 1200, def: 1200, stars: ["Moon", "Uranus"], password: "41949033", starchips: 120, description: "Armed with Psycho Sword, this sinister cutthroat rules the outer land." }, { id: 242, name: "Candle of Fate", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 600, def: 600, stars: ["Mars", "Moon"], password: "47695416", starchips: 25, description: "An opponent's fate is decided when the flames of each finger are extinguished." }, { id: 243, name: "Water Element", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 900, def: 700, stars: ["Neptune", "Saturn"], password: "3732747", starchips: 35, description: "A water spirit that envelops its opponent in a thick fog to cover its attack." }, { id: 244, name: "Dissolverock", kind: "monster", type: "Rock", attribute: "Earth", level: 3, atk: 900, def: 1e3, stars: ["Mars", "Venus"], password: "40826495", starchips: 50, description: "A monster borne from the lava pits. Generates intensive heat that can melt away its enemies." }, { id: 245, name: "Meda Bat", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 800, def: 400, stars: ["Moon", "Neptune"], password: "76211194", starchips: 25, description: 'An eyeball fiend created by a servant of darkness. Uses "Dark Spheres" to blow away its enemies.' }, { id: 246, name: "One Who Hunts Souls", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 4, atk: 1100, def: 1e3, stars: ["Moon", "Mercury"], password: "3606209", starchips: 60, description: "A creature with a sword that gains its power from the life forces of its victims." }, { id: 247, name: "Root Water", kind: "monster", type: "Fish", attribute: "Water", level: 3, atk: 900, def: 800, stars: ["Neptune", "Sun"], password: "39004808", starchips: 40, description: "An amphibian capable of calling up a massive tidal wave from the dark seas to wipe out enemy monsters." }, { id: 248, name: "Master & Expert", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1200, def: 1e3, stars: ["Jupiter", "Venus"], password: "75499502", starchips: 70, description: "A fearsome duo consisting of a beast master and its loyal servant." }, { id: 249, name: "Water Omotics", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1400, def: 1200, stars: ["Neptune", "Moon"], password: "2483611", starchips: 120, description: "Transforms the water overflowing from a jar into attacking dragons." }, { id: 250, name: "Hyo", kind: "monster", type: "Warrior", attribute: "Water", level: 3, atk: 800, def: 1200, stars: ["Neptune", "Mercury"], password: "38982356", starchips: 55, description: "An ice warrior whose slightest touch freezes an opponent." }, { id: 251, name: "Enchanting Mermaid", kind: "monster", type: "Fish", attribute: "Water", level: 3, atk: 1200, def: 900, stars: ["Neptune", "Venus"], password: "75376965", starchips: 60, description: "A beautiful mermaid that lures voyagers to a watery grave." }, { id: 252, name: "Nekogal #1", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 1100, def: 900, stars: ["Jupiter", "Mercury"], password: "1761063", starchips: 999999, description: "A cat creature that looks cute to the eye but delivers scratching blows with its sharp claws." }, { id: 253, name: "Angelwitch", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 3, atk: 800, def: 1e3, stars: ["Mercury", "Neptune"], password: "37160778", starchips: 45, description: "A creature that chose the path of sorcery to become a witch." }, { id: 254, name: "Embryonic Beast", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 500, def: 750, stars: ["Moon", "Mars"], password: "64154377", starchips: 25, description: "A repulsive monster with a gaping belly that swallows almost anything." }, { id: 255, name: "Prevent Rat", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 500, def: 2e3, stars: ["Jupiter", "Uranus"], password: "549481", starchips: 100, description: "This monster is shielded by a hide covered in thick hair." }, { id: 256, name: "Dimensional Warrior", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1200, def: 1e3, stars: ["Venus", "Mars"], password: "37043180", starchips: 70, description: "A monster capable of creating dimensional rifts to trap its enemies." }, { id: 257, name: "Stone Armadiller", kind: "monster", type: "Rock", attribute: "Earth", level: 3, atk: 800, def: 1200, stars: ["Uranus", "Sun"], password: "63432835", starchips: 55, description: "With a body armored by rock-hard fur, this monster features excellent defense capabilities." }, { id: 258, name: "Beastking of the Swamps", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1e3, def: 1100, stars: ["Uranus", "Mercury"], password: "99426834", starchips: 60, description: "This creature changes the ground at its feet into quicksand to ensnare its enemies." }, { id: 259, name: "Ancient Sorcerer", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 4, atk: 1e3, def: 1300, stars: ["Mercury", "Moon"], password: "36821538", starchips: 80, description: "A master fighter that uses various staffs to render enemies unconscious." }, { id: 260, name: "Lunar Queen Elzaim", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 750, def: 1100, stars: ["Moon", "Venus"], password: "62210247", starchips: 45, description: "A lovely moon goddess that can throw up a lunar curtain to block enemy attacks." }, { id: 261, name: "Wicked Mirror", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 700, def: 600, stars: ["Venus", "Jupiter"], password: "15150371", starchips: 30, description: "A malevolent mirror that hypnotizes a beholder and renders the victim susceptible to attacks." }, { id: 262, name: "The Little Swordsman of Aile", kind: "monster", type: "Warrior", attribute: "Water", level: 3, atk: 800, def: 1300, stars: ["Neptune", "Mars"], password: "25109950", starchips: 60, description: "An elf warrior mounted on a huge lizard." }, { id: 263, name: "Rock Ogre Grotto #2", kind: "monster", type: "Rock", attribute: "Earth", level: 3, atk: 700, def: 1400, stars: ["Uranus", "Sun"], password: "62193699", starchips: 60, description: "A stone golem that turns opponents into rocks and crushes them to dust." }, { id: 264, name: "Wing Egg Elf", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 500, def: 1300, stars: ["Sun", "Mars"], password: "98582704", starchips: 45, description: "Hiding within its eggshell, this creature blocks enemy attacks with its massive wings." }, { id: 265, name: "The Furious Sea King", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 800, def: 700, stars: ["Neptune", "Jupiter"], password: "18710707", starchips: 30, description: "Grand King of the Seven Seas. Able to summon massive tidal waves to drown the enemy." }, { id: 266, name: "Princess of Tsurugi", kind: "monster", type: "Warrior", attribute: "Wind", level: 3, atk: 900, def: 700, stars: ["Saturn", "Venus"], password: "51371017", starchips: 35, description: "A queen of swords that is virtually unequalled in her mastery of every blade imaginable to man." }, { id: 267, name: "Unknown Warrior of Fiend", kind: "monster", type: "Warrior", attribute: "Dark", level: 3, atk: 1e3, def: 500, stars: ["Mercury", "Mars"], password: "97360116", starchips: 30, description: "The speed of this warrior creates an intense vacuum that can actually slice through a monster's hide." }, { id: 268, name: "Sectarian of Secrets", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 2, atk: 700, def: 500, stars: ["Mercury", "Jupiter"], password: "15507080", starchips: 25, description: "A sorcerer that worships the dark forces and can summon a massive hand to drag away opponents into the netherworld." }, { id: 269, name: "Versago the Destroyer", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1100, def: 900, stars: ["Mercury", "Saturn"], password: "50259460", starchips: 55, description: "A lord of destruction born from the heart of darkness, this creature can summon storms to destroy opponents." }, { id: 270, name: "Wetha", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 1e3, def: 900, stars: ["Neptune", "Saturn"], password: "96643568", starchips: 50, description: "A rain spirit that can summon typhoons to blow away its enemies." }, { id: 271, name: "Megirus Light", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 900, def: 600, stars: ["Mercury", "Uranus"], password: "23032273", starchips: 30, description: "This creature's ominous eyes can unleash piercing rays against its enemies." }, { id: 272, name: "Mavelus", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1300, def: 900, stars: ["Mars", "Mercury"], password: "59036972", starchips: 70, description: "Related to the phoenix, this creature dwells in the mountains. Its fiery breath is extremely scorching." }, { id: 273, name: "Ancient Tree of Enlightenment", kind: "monster", type: "Plant", attribute: "Earth", level: 3, atk: 600, def: 1500, stars: ["Jupiter", "Pluto"], password: "86421986", starchips: 60, description: "Armed with a wealth of knowledge, this monster is able to block just about any attack." }, { id: 274, name: "Green Phantom King", kind: "monster", type: "Plant", attribute: "Earth", level: 3, atk: 500, def: 1600, stars: ["Jupiter", "Neptune"], password: "22910685", starchips: 60, description: "This youthful king of the forests lives in a green world, abundant with trees and wildlife." }, { id: 275, name: "Ground Attacker Bugroth", kind: "monster", type: "Machine", attribute: "Earth", level: 4, atk: 1500, def: 1e3, stars: ["Uranus", "Moon"], password: "58314394", starchips: 100, description: "A land-based armored robot that is said to once have marine attack capabilities." }, { id: 276, name: "Ray & Temperature", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 1e3, def: 1e3, stars: ["Sun", "Saturn"], password: "85309439", starchips: 55, description: "The Sun and the North Wind join hands to deliver a devastating combination of heat and gale-force winds." }, { id: 277, name: "Gorgon Egg", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 300, def: 1300, stars: ["Moon", "Jupiter"], password: "11793047", starchips: 35, description: "A gorgon's egg with eyes said to create whatever creature crosses its view." }, { id: 278, name: "Petit Moth", kind: "monster", type: "Insect", attribute: "Earth", level: 1, atk: 300, def: 200, stars: ["Jupiter", "Sun"], password: "58192742", starchips: 10, description: "Nobody has any idea what creature may spawn from this mysterious larva." }, { id: 279, name: "King Fog", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 1e3, def: 900, stars: ["Mercury", "Neptune"], password: "84686841", starchips: 50, description: "A spectre that dwells in a blinding curtain of smoke." }, { id: 280, name: "Protector of the Throne", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 800, def: 1500, stars: ["Uranus", "Venus"], password: "10071456", starchips: 80, description: "A creature that protects the king's throne from usurpers." }, { id: 281, name: "Mystic Clown", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1500, def: 1e3, stars: ["Mercury", "Moon"], password: "47060154", starchips: 100, description: "Nothing can stop the mad attack of this powerful creature." }, { id: 282, name: "Mystical Sheep #2", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 800, def: 1e3, stars: ["Venus", "Saturn"], password: "83464209", starchips: 45, description: "A monstrous sheep with a long tail for hypnotizing enemies to render them powerless." }, { id: 283, name: "Holograh", kind: "monster", type: "Machine", attribute: "Earth", level: 3, atk: 1100, def: 700, stars: ["Sun", "Jupiter"], password: "10859908", starchips: 45, description: "A monster machine that generates images to confuse its enemies, making them prone to attacks." }, { id: 284, name: "Tao the Chanter", kind: "monster", type: "Spellcaster", attribute: "Earth", level: 3, atk: 1200, def: 900, stars: ["Venus", "Uranus"], password: "46247516", starchips: 999999, description: "A magic-user that corrodes the yin and yang to create a twisted power to attack enemies." }, { id: 285, name: "Serpent Marauder", kind: "monster", type: "Reptile", attribute: "Earth", level: 2, atk: 700, def: 600, stars: ["Neptune", "Sun"], password: "82742611", starchips: 30, description: "A snake with a single eye that blows an icy breath to freeze its opponents." }, { id: 286, name: "Gatekeeper", kind: "monster", type: "Machine", attribute: "Dark", level: 5, atk: 1500, def: 1800, stars: ["Mercury", "Mars"], password: "19737320", starchips: 290, description: "An indestructible machine built to protect key entrances." }, { id: 287, name: "Ogre of the Black Shadow", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 4, atk: 1200, def: 1400, stars: ["Moon", "Saturn"], password: "45121025", starchips: 120, description: "An ogre possessed by the powers of the dark. Few can withstand its rapid charge." }, { id: 288, name: "Dark Artist", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 600, def: 1400, stars: ["Mercury", "Jupiter"], password: "72520073", starchips: 999999, description: "A demented artist that creates objets d'art to crush enemies." }, { id: 289, name: "Change Slime", kind: "monster", type: "Aqua", attribute: "Water", level: 1, atk: 400, def: 300, stars: ["Neptune", "Moon"], password: "18914778", starchips: 15, description: "A shape-shifting slime that is capable of adopting the form of other creatures." }, { id: 290, name: "Moon Envoy", kind: "monster", type: "Warrior", attribute: "Light", level: 4, atk: 1100, def: 1e3, stars: ["Moon", "Saturn"], password: "45909477", starchips: 60, description: "A servant of the moon goddess, this warrior wields a pike with a spectacular crescent-shaped blade." }, { id: 291, name: "Fireyarou", kind: "monster", type: "Pyro", attribute: "Fire", level: 4, atk: 1300, def: 1e3, stars: ["Mars", "Saturn"], password: "71407486", starchips: 80, description: "A malevolent creature wrapped in flames that attacks enemies with intense fire." }, { id: 292, name: "Psychic Kappa", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 400, def: 1e3, stars: ["Neptune", "Venus"], password: "7892180", starchips: 30, description: "An amphibian with extrasensory powers for blocking attacks." }, { id: 293, name: "Masaki the Legendary Swordsman", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1100, def: 1100, stars: ["Sun", "Uranus"], password: "44287299", starchips: 70, description: "Legendary swordmaster and a veteran of over 100 battles." }, { id: 294, name: "Dragoness the Wicked Knight", kind: "monster", type: "Warrior", attribute: "Wind", level: 3, atk: 1200, def: 900, stars: ["Saturn", "Mercury"], password: "70681994", starchips: 60, description: "A warrior equipped with equipment fashioned from dragon scales." }, { id: 295, name: "Bio Plant", kind: "monster", type: "Fiend", attribute: "Dark", level: 3, atk: 600, def: 1300, stars: ["Jupiter", "Moon"], password: "7670542", starchips: 50, description: "A monstrous creature born from a failed lab experiment." }, { id: 296, name: "One-eyed Shield Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 3, atk: 700, def: 1300, stars: ["Saturn", "Pluto"], password: "33064647", starchips: 55, description: "This dragon wears a shield not only for its own protection but also for ramming its enemies." }, { id: 297, name: "Cyber Soldier of Darkworld", kind: "monster", type: "Machine", attribute: "Dark", level: 4, atk: 1400, def: 1200, stars: ["Moon", "Uranus"], password: "75559356", starchips: 120, description: "An unstoppable mechanical soldier powered by dark forces." }, { id: 298, name: "Wicked Dragon with the Ersatz Head", kind: "monster", type: "Dragon", attribute: "Wind", level: 3, atk: 900, def: 900, stars: ["Moon", "Neptune"], password: "2957055", starchips: 45, description: "A two-headed dragon with a pair of vicious jaws for crushing its enemies." }, { id: 299, name: "Sonic Maid", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1200, def: 900, stars: ["Sun", "Pluto"], password: "38942059", starchips: 999999, description: "A maiden that uses sound to her advantage. She wields a scythe that's shaped like a musical note." }, { id: 300, name: "Kurama", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 3, atk: 800, def: 800, stars: ["Saturn", "Neptune"], password: "85705804", starchips: 35, description: "A vicious bird that attacks from the skies with its whip-like tail." }, { id: 301, name: "Legendary Sword", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "61854111", starchips: 800, description: "A sword that brings out the best in warriors. It cannot be used by servants of the dark." }, { id: 302, name: "Sword of Dark Destruction", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "37120512", starchips: 800, description: "Dark forces increase the power of Warriors!" }, { id: 303, name: "Dark Energy", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "4614116", starchips: 800, description: "Dark forces increase the power of Fiends and other monsters of the Dark!" }, { id: 304, name: "Axe of Despair", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "40619825", starchips: 800, description: "Fiends and Beast-Warriors can constantly use their maximum strength!" }, { id: 305, name: "Laser Cannon Armor", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "77007920", starchips: 800, description: "Arms Insects with a powerful laser!" }, { id: 306, name: "Insect Armor with Laser Cannon", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "3492538", starchips: 800, description: "Allows Insects to fire an intense blast of fire!" }, { id: 307, name: "Elf's Light", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "39897277", starchips: 800, description: "Increases the power of elves with mystical light!" }, { id: 308, name: "Beast Fangs", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "46009906", starchips: 800, description: "Increases the power of Beasts and other fanged monsters!" }, { id: 309, name: "Steel Shell", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "2370081", starchips: 800, description: "Boosts the power of shelled monsters! Said to have no effect on those without shells." }, { id: 310, name: "Vile Germs", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "39774685", starchips: 800, description: "Vile microbes boost the power of Plants in the woods!" }, { id: 311, name: "Black Pendant", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "65169794", starchips: 800, description: "This pendant grants extra power to Dark sorcerers!" }, { id: 312, name: "Silver Bow and Arrow", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "1557499", starchips: 800, description: "Silver bow and arrow enhances the power of Fairies." }, { id: 313, name: "Horn of Light", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "38552107", starchips: 800, description: "Increases the power of horned creatures! Has no effect on Dark monsters." }, { id: 314, name: "Horn of the Unicorn", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "64047146", starchips: 800, description: "Increases the power of Dark monsters with horns!" }, { id: 315, name: "Dragon Treasure", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "1435851", starchips: 800, description: "A legendary treasure that increases the power of dragons." }, { id: 316, name: "Electro-whip", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "37820550", starchips: 800, description: "A whip for paralyzing enemies. Increases power when equipped with female creatures." }, { id: 317, name: "Cyber Shield", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "63224564", starchips: 800, description: "Increases the power of female monsters by changing their attitudes." }, { id: 318, name: "Elegant Egotist", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "90219263", starchips: 999999, description: "Creates two doppelgangers of Harpy Lady for three-pronged attacks!" }, { id: 319, name: "Mystical Moon", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "36607978", starchips: 800, description: "Moonlight increases the power of Beasts!" }, { id: 320, name: "Stop Defense", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "63102017", starchips: 800, description: "Forces an opponent's monster card positioned for defense into the attack position." }, { id: 321, name: "Malevolent Nuzzler", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "99597615", starchips: 800, description: "Diabolic forces act to increase the power of female and Dark monsters!" }, { id: 322, name: "Violet Crystal", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "15052462", starchips: 800, description: "Mystic forces from the crystal increase the power of Zombies." }, { id: 323, name: "Book of Secret Arts", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "91595718", starchips: 800, description: "A magic book for increasing the power of magic-users. It cannot be used by bad-hearted sorcerers." }, { id: 324, name: "Invigoration", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "98374133", starchips: 800, description: "Increases the power of Thunder, Rock, and Pyro monsters." }, { id: 325, name: "Machine Conversion Factory", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "25769732", starchips: 999999, description: "A manufacturing facility that tunes up all Machine monsters." }, { id: 326, name: "Raise Body Heat", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "51267887", starchips: 800, description: "Absorbs the sun's energy to increase the power of Dinosaurs!" }, { id: 327, name: "Follow Wind", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "98252586", starchips: 800, description: "The winds provide support to increase the power of Winged Beasts and other flying monsters!" }, { id: 328, name: "Power of Kaishin", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "77027445", starchips: 800, description: "Poseidon's Strength is shared to boost the power of Aqua, Fish, and Sea Serpent monsters!" }, { id: 329, name: "Dragon Capture Jar", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "50045299", starchips: 999999, description: "Destroys all opponent Dragon monsters on the playfield!" }, { id: 330, name: "Forest", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "87430998", starchips: 55, description: "Changes the field in favor of Beast-Warrior, Insect, Plant, and Beast monsters!" }, { id: 331, name: "Wasteland", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "23424603", starchips: 55, description: "Changes the field in favor of Zombie, Dinosaur and Rock monsters!" }, { id: 332, name: "Mountain", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "50913601", starchips: 55, description: "Changes the field in favor of Dragon, Winged Beast, and Thunder monsters!" }, { id: 333, name: "Sogen", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "86318356", starchips: 55, description: "Changes the field to meadow land in favor of Warrior and Beast-Warrior monsters!" }, { id: 334, name: "Umi", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "22702055", starchips: 55, description: "Changes the field in favor of Aqua and Thunder monsters, but unfavorable to Machine and Pyro monsters!" }, { id: 335, name: "Yami", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "59197169", starchips: 55, description: "Changes the field in favor of Magic-User and Fiend monsters, but unfavorable to Fairy monsters!" }, { id: 336, name: "Dark Hole", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "53129443", starchips: 2e4, description: "Sucks up every card in play on the field!" }, { id: 337, name: "Raigeki", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "12580477", starchips: 999999, description: "Destroys every opposing monster with a stroke of lightning!" }, { id: 338, name: "Mooyan Curry", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "58074572", starchips: 999999, description: "A delicious beef curry increases Life Points by 200!" }, { id: 339, name: "Red Medicine", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "38199696", starchips: 55, description: "A magic potion that increases Life Points by 500!" }, { id: 340, name: "Goblin's Secret Remedy", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "11868825", starchips: 2e4, description: "A goblin's herb that increases Life Points by 1000!" }, { id: 341, name: "Soul of the Pure", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "47852924", starchips: 35e3, description: "A fairy potion that increases Life Points by 2000!" }, { id: 342, name: "Dian Keto the Cure Master", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "84257639", starchips: 999999, description: "A mystical power that increases Life Points by 5000!" }, { id: 343, name: "Sparks", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "76103675", starchips: 10, description: "A shower of sparks inflicts 50 points of damage to your opponent's Life Points!!" }, { id: 344, name: "Hinotama", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "46130346", starchips: 55, description: "A fireball inflicts 100 points of damage to your opponent's Life Points!!" }, { id: 345, name: "Final Flame", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "73134081", starchips: 2e4, description: "Flames inflict 200 points of damage to your opponent's Life Points!!" }, { id: 346, name: "Ookazi", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "19523799", starchips: 35e3, description: "Flames inflict 500 points of damage to your opponent's Life Points!" }, { id: 347, name: "Tremendous Fire", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "46918794", starchips: 999999, description: "An inferno inflicts 1000 points of damage to your opponent's Life Points!" }, { id: 348, name: "Swords of Revealing Light", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "72302403", starchips: 999999, description: "Enemy monsters are revealed and your opponent cannot attack for three turns." }, { id: 349, name: "Spellbinding Circle", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "18807108", starchips: 999999, description: "A curse reduces the power of all enemy monsters!" }, { id: 350, name: "Dark-piercing Light", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "45895206", starchips: 999999, description: "A dazzling light reveals all monsters on the playing field." }, { id: 351, name: "Yaranzo", kind: "monster", type: "Zombie", attribute: "Dark", level: 4, atk: 1300, def: 1500, stars: ["Moon", "Mercury"], password: "71280811", starchips: 160, description: "A monster that attacks anybody who attempts to open its lid." }, { id: 352, name: "Kanan the Swordmistress", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1400, def: 1400, stars: ["Uranus", "Neptune"], password: "12829151", starchips: 160, description: "A lady swordsman that floats like a butterfly and stings like a bee." }, { id: 353, name: "Takriminos", kind: "monster", type: "Sea Serpent", attribute: "Water", level: 4, atk: 1500, def: 1200, stars: ["Neptune", "Mercury"], password: "44073668", starchips: 140, description: "A finned creature distantly related to sea Dragons." }, { id: 354, name: "Stuffed Animal", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1200, def: 900, stars: ["Moon", "Mars"], password: "71068263", starchips: 60, description: "A deceptively cute stuffed animal that bites." }, { id: 355, name: "Megasonic Eye", kind: "monster", type: "Machine", attribute: "Dark", level: 5, atk: 1500, def: 1800, stars: ["Moon", "Jupiter"], password: "7562372", starchips: 290, description: "A cryptic doomsday machine that comes from the edge of the universe." }, { id: 356, name: "Super War-lion", kind: "monster", type: "Beast", attribute: "Earth", level: 7, atk: 2300, def: 2100, stars: ["Jupiter", "Venus"], password: null, starchips: null, description: "A very vicious lion with sharp and long claws." }, { id: 357, name: "Yamadron", kind: "monster", type: "Dragon", attribute: "Fire", level: 5, atk: 1600, def: 1800, stars: ["Mars", "Uranus"], password: "70345785", starchips: 320, description: "A three-headed, fire-breathing monster." }, { id: 358, name: "Seiyaryu", kind: "monster", type: "Dragon", attribute: "Light", level: 7, atk: 2500, def: 2300, stars: ["Sun", "Neptune"], password: "6740720", starchips: 1700, description: "A sacred dragon that burns away wickedness with its mystical flames." }, { id: 359, name: "Three-legged Zombies", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1100, def: 800, stars: ["Moon", "Pluto"], password: "33734439", starchips: 50, description: "Bony and Tubby, a friendly pair of skeletons." }, { id: 360, name: "Zera The Mant", kind: "monster", type: "Fiend", attribute: "Dark", level: 8, atk: 2800, def: 2300, stars: ["Moon", "Saturn"], password: null, starchips: null, description: "A huge, brutal monster that attacks with razor-sharp claws." }, { id: 361, name: "Flying Penguin", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1200, def: 1e3, stars: ["Neptune", "Jupiter"], password: "5628232", starchips: 70, description: "A rare penguin that flies with the wings on its head." }, { id: 362, name: "Millennium Shield", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 0, def: 3e3, stars: ["Uranus", "Mars"], password: "32012841", starchips: 200, description: "A Millennium Item candidate that is said to block any powerful attack." }, { id: 363, name: "Fairy's Gift", kind: "monster", type: "Spellcaster", attribute: "Light", level: 4, atk: 1400, def: 1e3, stars: ["Jupiter", "Mercury"], password: "68401546", starchips: 120, description: "Flies around spreading happiness to all." }, { id: 364, name: "Black Luster Soldier", kind: "monster", type: "Warrior", attribute: "Dark", level: 8, atk: 3e3, def: 2500, stars: ["Moon", "Uranus"], password: null, starchips: null, description: "A powerful warrior with the same capabilities as the legendary Blue-eyes White Dragon." }, { id: 365, name: "Fiend's Mirror", kind: "monster", type: "Fiend", attribute: "Dark", level: 6, atk: 2100, def: 1800, stars: ["Venus", "Pluto"], password: null, starchips: null, description: "An arcane glass that draws its enemies into the mirror world." }, { id: 366, name: "Labyrinth Wall", kind: "monster", type: "Rock", attribute: "Earth", level: 5, atk: 0, def: 3e3, stars: ["Uranus", "Jupiter"], password: "67284908", starchips: 200, description: "Walls appear on the field to form a labyrinth with no exit." }, { id: 367, name: "Jirai Gumo", kind: "monster", type: "Insect", attribute: "Earth", level: 4, atk: 2200, def: 100, stars: ["Jupiter", "Uranus"], password: "94773007", starchips: 80, description: "A monster spider that dwells under the earth." }, { id: 368, name: "Shadow Ghoul", kind: "monster", type: "Zombie", attribute: "Dark", level: 5, atk: 1600, def: 1300, stars: ["Moon", "Pluto"], password: "30778711", starchips: 180, description: "A dangerous zombie that crawls in the dark." }, { id: 369, name: "Wall Shadow", kind: "monster", type: "Warrior", attribute: "Dark", level: 7, atk: 1600, def: 3e3, stars: ["Moon", "Neptune"], password: "63162310", starchips: 999999, description: "An unusually fast monster that sweeps across walls to attack its enemies." }, { id: 370, name: "Labyrinth Tank", kind: "monster", type: "Machine", attribute: "Dark", level: 7, atk: 2400, def: 2400, stars: ["Moon", "Mercury"], password: "99551425", starchips: 999999, description: "A tank that races around a labyrinth hunting down its enemies." }, { id: 371, name: "Sanga of the Thunder", kind: "monster", type: "Thunder", attribute: "Light", level: 7, atk: 2600, def: 2200, stars: ["Pluto", "Mars"], password: "25955164", starchips: 999999, description: "A golem that uses lightning attacks similar to the Labyrinth Brothers." }, { id: 372, name: "Kazejin", kind: "monster", type: "Spellcaster", attribute: "Wind", level: 7, atk: 2400, def: 2200, stars: ["Saturn", "Mars"], password: "62340868", starchips: 999999, description: "A golem that controls the winds like the Labyrinth Brothers." }, { id: 373, name: "Suijin", kind: "monster", type: "Aqua", attribute: "Water", level: 7, atk: 2500, def: 2400, stars: ["Neptune", "Saturn"], password: "98434877", starchips: 999999, description: "A golem that uses water attacks like the Labyrinth Brothers." }, { id: 374, name: "Gate Guardian", kind: "monster", type: "Warrior", attribute: "Dark", level: 11, atk: 3750, def: 3400, stars: ["Moon", "Mars"], password: null, starchips: null, description: "Sanga, Kazejin, and Suijin join to form a single, powerful monster." }, { id: 375, name: "Dungeon Worm", kind: "monster", type: "Insect", attribute: "Earth", level: 5, atk: 1800, def: 1500, stars: ["Uranus", "Moon"], password: "51228280", starchips: 290, description: "Hidden under the floors of a labyrinth, it swallows any who pass above." }, { id: 376, name: "Monster Tamer", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 1800, def: 1600, stars: ["Jupiter", "Pluto"], password: "97612389", starchips: 320, description: "A master of monsters that exercises control over several creatures." }, { id: 377, name: "Ryu-kishin Powered", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1600, def: 1200, stars: ["Moon", "Jupiter"], password: "24611934", starchips: 160, description: "Ryu-kishin enhanced by the powers of darkness. Very sharp talons make it a worthy opponent." }, { id: 378, name: "Swordstalker", kind: "monster", type: "Warrior", attribute: "Dark", level: 6, atk: 2e3, def: 1600, stars: ["Moon", "Saturn"], password: "50005633", starchips: 400, description: "A monster formed by the vengeful souls of those who passed away in battle." }, { id: 379, name: "La Jinn the Mystical Genie", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1800, def: 1e3, stars: ["Mercury", "Saturn"], password: "97590747", starchips: 160, description: "A genie of the lamp that's at the beck and call of its master." }, { id: 380, name: "Blue-eyes Ultimate Dragon", kind: "monster", type: "Dragon", attribute: "Light", level: 12, atk: 4500, def: 3800, stars: ["Sun", "Venus"], password: null, starchips: null, description: "The ultimate dragon formed by the fusion of three Blue-eyes White Dragons." }, { id: 381, name: "Toon Alligator", kind: "monster", type: "Reptile", attribute: "Water", level: 4, atk: 800, def: 1600, stars: ["Neptune", "Mars"], password: "59383041", starchips: 120, description: "An alligator monster straight from the cartoons." }, { id: 382, name: "Rude Kaiser", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 5, atk: 1800, def: 1600, stars: ["Uranus", "Sun"], password: "26378150", starchips: 320, description: "With an axe in each hand, this monster delivers heavy damage." }, { id: 383, name: "Parrot Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 5, atk: 2e3, def: 1300, stars: ["Saturn", "Sun"], password: "62762898", starchips: 290, description: "A dragon from the cartoons that's more dangerous than it appears to be." }, { id: 384, name: "Dark Rabbit", kind: "monster", type: "Beast", attribute: "Dark", level: 4, atk: 1100, def: 1500, stars: ["Moon", "Uranus"], password: "99261403", starchips: 120, description: "A cartoon rabbit that quickly leaps all over the place, making it a difficult target." }, { id: 385, name: "Bickuribox", kind: "monster", type: "Fiend", attribute: "Dark", level: 7, atk: 2300, def: 2e3, stars: ["Moon", "Neptune"], password: "25655502", starchips: 900, description: "A jack-in-the-box that excels in surprise attacks." }, { id: 386, name: "Harpie's Pet Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 7, atk: 2e3, def: 2500, stars: ["Saturn", "Moon"], password: "52040216", starchips: 999999, description: "A favorite pet for harpies, but a very dangerous dragon." }, { id: 387, name: "Mystic Lamp", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 1, atk: 400, def: 300, stars: ["Mercury", "Uranus"], password: "98049915", starchips: 15, description: "A lamp used by wizards to mix potions." }, { id: 388, name: "Pendulum Machine", kind: "monster", type: "Machine", attribute: "Dark", level: 6, atk: 1750, def: 2e3, stars: ["Mercury", "Neptune"], password: "24433920", starchips: 1e3, description: "A horrible torture machine with a large pendulum blade." }, { id: 389, name: "Giltia the D. Knight", kind: "monster", type: "Warrior", attribute: "Light", level: 5, atk: 1850, def: 1500, stars: ["Sun", "Mars"], password: "51828629", starchips: 290, description: "Armed with a soul-searing spear, this creature favors magic attacks." }, { id: 390, name: "Launcher Spider", kind: "monster", type: "Machine", attribute: "Fire", level: 7, atk: 2200, def: 2500, stars: ["Mars", "Pluto"], password: "87322377", starchips: 999999, description: "A spider machine that launches explosive rockets against its enemies." }, { id: 391, name: "Zoa", kind: "monster", type: "Fiend", attribute: "Dark", level: 7, atk: 2600, def: 1900, stars: ["Moon", "Mercury"], password: "24311372", starchips: 999999, description: "A monster whose full potential can be achieved when transformed into its metal form." }, { id: 392, name: "Metalzoa", kind: "monster", type: "Machine", attribute: "Dark", level: 8, atk: 3e3, def: 2300, stars: ["Moon", "Mars"], password: "50705071", starchips: 999999, description: "A metallic Zoa capable of intensive attacks." }, { id: 393, name: "Zone Eater", kind: "monster", type: "Aqua", attribute: "Water", level: 1, atk: 250, def: 200, stars: ["Neptune", "Sun"], password: "86100785", starchips: 10, description: "A sea creature that swallows enemies and slowly digests them." }, { id: 394, name: "Steel Scorpion", kind: "monster", type: "Machine", attribute: "Earth", level: 1, atk: 250, def: 300, stars: ["Jupiter", "Neptune"], password: "13599884", starchips: 10, description: "An iron-tailed monster equipped with very sharp scissors." }, { id: 395, name: "Dancing Elf", kind: "monster", type: "Fairy", attribute: "Wind", level: 1, atk: 300, def: 200, stars: ["Jupiter", "Sun"], password: "59983499", starchips: 10, description: "An elf that dances across the sky with wings of razor-sharp blades." }, { id: 396, name: "Ocubeam", kind: "monster", type: "Fairy", attribute: "Light", level: 5, atk: 1550, def: 1650, stars: ["Saturn", "Venus"], password: "86088138", starchips: 260, description: "Frightening in appearance, this creature uses its large eyes and ears to keep track of any movement." }, { id: 397, name: "Leghul", kind: "monster", type: "Insect", attribute: "Earth", level: 1, atk: 300, def: 350, stars: ["Jupiter", "Moon"], password: "12472242", starchips: 15, description: "Not a very powerful monster despite its large fangs and spikes." }, { id: 398, name: "Ooguchi", kind: "monster", type: "Aqua", attribute: "Water", level: 1, atk: 300, def: 250, stars: ["Neptune", "Moon"], password: "58861941", starchips: 10, description: "A monstrous bullfrog with poison spikes." }, { id: 399, name: "Swordsman from a Foreign Land", kind: "monster", type: "Warrior", attribute: "Earth", level: 1, atk: 250, def: 250, stars: ["Uranus", "Venus"], password: "85255550", starchips: 10, description: "An eastern warrior armed with a cursed sword." }, { id: 400, name: "Emperor of the Land and Sea", kind: "monster", type: "Reptile", attribute: "Water", level: 5, atk: 1800, def: 1500, stars: ["Neptune", "Venus"], password: "11250655", starchips: 290, description: "A fire-breathing reptilian monster." }, { id: 401, name: "Ushi Oni", kind: "monster", type: "Fiend", attribute: "Dark", level: 6, atk: 2150, def: 1950, stars: ["Jupiter", "Venus"], password: "48649353", starchips: 700, description: "A bull monster resurrected by the dark arts that appears from inside a jar." }, { id: 402, name: "Monster Eye", kind: "monster", type: "Fiend", attribute: "Dark", level: 1, atk: 250, def: 350, stars: ["Moon", "Jupiter"], password: "84133008", starchips: 15, description: "A servant that maintains a close watch on anything and everything. It throws up a smokescreen when discovered." }, { id: 403, name: "Leogun", kind: "monster", type: "Beast", attribute: "Earth", level: 5, atk: 1750, def: 1550, stars: ["Uranus", "Mercury"], password: "10538007", starchips: 290, description: `Huge monster with a lion's mane similar to the "King of Beasts".` }, { id: 404, name: "Tatsunootoshigo", kind: "monster", type: "Beast", attribute: "Earth", level: 5, atk: 1350, def: 1600, stars: ["Neptune", "Mercury"], password: "47922711", starchips: 180, description: "A fast-moving sea monster that has the bodies of a horse and a fish." }, { id: 405, name: "Saber Slasher", kind: "monster", type: "Machine", attribute: "Dark", level: 5, atk: 1450, def: 1500, stars: ["Moon", "Saturn"], password: "73911410", starchips: 180, description: "A rampaging machine that wields a massive sword." }, { id: 406, name: "Yaiba Robo", kind: "monster", type: "Machine", attribute: "Dark", level: 4, atk: 1e3, def: 1300, stars: ["Moon", "Uranus"], password: "10315429", starchips: 80, description: "A machine with several blades hidden within its square body." }, { id: 407, name: "Machine King", kind: "monster", type: "Machine", attribute: "Earth", level: 6, atk: 2200, def: 2e3, stars: ["Mars", "Sun"], password: "46700124", starchips: 800, description: "Armored with super alloy, this robot attacks with blasts of fire launched from both arms." }, { id: 408, name: "Giant Mech-soldier", kind: "monster", type: "Machine", attribute: "Earth", level: 6, atk: 1750, def: 1900, stars: ["Moon", "Neptune"], password: "72299832", starchips: 400, description: "This monster swings an earth-shaking axe that can eliminate enemies with a single blow." }, { id: 409, name: "Metal Dragon", kind: "monster", type: "Machine", attribute: "Wind", level: 6, atk: 1850, def: 1700, stars: ["Mars", "Moon"], password: "9293977", starchips: 350, description: "A golden, fire-breathing dragon that burns any opponent in its path." }, { id: 410, name: "Mechanical Spider", kind: "monster", type: "Machine", attribute: "Earth", level: 2, atk: 400, def: 500, stars: ["Jupiter", "Mercury"], password: "45688586", starchips: 20, description: "A spider-shaped, mechanized monster with sickles at the end of its legs." }, { id: 411, name: "Bat", kind: "monster", type: "Machine", attribute: "Wind", level: 1, atk: 300, def: 350, stars: ["Moon", "Mercury"], password: "72076281", starchips: 15, description: "A mechanized bat that attacks by dropping explosion orbs." }, { id: 412, name: "Giga-tech Wolf", kind: "monster", type: "Machine", attribute: "Earth", level: 4, atk: 1200, def: 1400, stars: ["Jupiter", "Uranus"], password: "8471389", starchips: 120, description: "A wolf made entirely of iron. Its steel jaws can bite through anything." }, { id: 413, name: "Cyber Soldier", kind: "monster", type: "Machine", attribute: "Dark", level: 5, atk: 1500, def: 1700, stars: ["Moon", "Mars"], password: "44865098", starchips: 260, description: "Round-shaped soldiers that roll around and act as guardians to the Machine King." }, { id: 414, name: "Shovel Crusher", kind: "monster", type: "Machine", attribute: "Earth", level: 3, atk: 900, def: 1200, stars: ["Uranus", "Neptune"], password: "71950093", starchips: 60, description: "Armed with a pair of shovels, this creature is a walking engine of destruction." }, { id: 415, name: "Mechanicalchacer", kind: "monster", type: "Machine", attribute: "Dark", level: 4, atk: 1850, def: 800, stars: ["Moon", "Jupiter"], password: "7359741", starchips: 120, description: "A hunter that relentlessly pursues its target by order of the Machine King." }, { id: 416, name: "Blocker", kind: "monster", type: "Machine", attribute: "Dark", level: 4, atk: 850, def: 1800, stars: ["Moon", "Saturn"], password: "34743446", starchips: 120, description: "Each separate part of this creature is an individual weapon capable of devastating attacks." }, { id: 417, name: "Blast Juggler", kind: "monster", type: "Machine", attribute: "Fire", level: 3, atk: 800, def: 900, stars: ["Mars", "Venus"], password: "70138455", starchips: 40, description: "A walking time device that loves to blow enemies away." }, { id: 418, name: "Golgoil", kind: "monster", type: "Machine", attribute: "Earth", level: 4, atk: 900, def: 1600, stars: ["Venus", "Neptune"], password: "7526150", starchips: 100, description: "A massive iron golem that appears from a dimensional rift." }, { id: 419, name: "Giganto", kind: "monster", type: "Machine", attribute: "Dark", level: 5, atk: 1700, def: 1800, stars: ["Moon", "Uranus"], password: "33621868", starchips: 350, description: "This creature swings around a huge spiked ball to destroy its enemies." }, { id: 420, name: "Cyber-Stein", kind: "monster", type: "Machine", attribute: "Dark", level: 2, atk: 700, def: 500, stars: ["Moon", "Neptune"], password: "69015963", starchips: 25, description: "Created in a basement lab, this infernal machine launches rockets from within its mouth." }, { id: 421, name: "Cyber Commander", kind: "monster", type: "Machine", attribute: "Dark", level: 2, atk: 750, def: 700, stars: ["Moon", "Mercury"], password: "6400512", starchips: 30, description: "A strike force equipped with rader detectors and sensors." }, { id: 422, name: "Jinzo #7", kind: "monster", type: "Machine", attribute: "Dark", level: 2, atk: 500, def: 400, stars: ["Moon", "Mars"], password: "32809211", starchips: 20, description: "Created in an underground lab, this artificial being occasionally goes berserk." }, { id: 423, name: "Dice Armadillo", kind: "monster", type: "Machine", attribute: "Earth", level: 5, atk: 1650, def: 1800, stars: ["Jupiter", "Pluto"], password: "69893315", starchips: 320, description: "An armadillo-like creature that forms a die whenever it rolls up its body." }, { id: 424, name: "Sky Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 6, atk: 1900, def: 1800, stars: ["Saturn", "Uranus"], password: "95288024", starchips: 1e3, description: "A bird-like dragon with four bladed wings." }, { id: 425, name: "Thunder Dragon", kind: "monster", type: "Thunder", attribute: "Light", level: 5, atk: 1600, def: 1500, stars: ["Pluto", "Jupiter"], password: "31786629", starchips: 230, description: "A dragon that summons thunder and lightning to attack its opponents." }, { id: 426, name: "Stone D.", kind: "monster", type: "Rock", attribute: "Earth", level: 7, atk: 2e3, def: 2300, stars: ["Uranus", "Mars"], password: "68171737", starchips: 900, description: "With a body consisting entirely of rocks, this dragon flings boulders at its enemies." }, { id: 427, name: "Kaiser Dragon", kind: "monster", type: "Dragon", attribute: "Light", level: 7, atk: 2300, def: 2e3, stars: ["Sun", "Jupiter"], password: "94566432", starchips: 900, description: "A very proud and powerful dragon emperor." }, { id: 428, name: "Magician of Faith", kind: "monster", type: "Spellcaster", attribute: "Light", level: 1, atk: 300, def: 400, stars: ["Sun", "Saturn"], password: "31560081", starchips: 999999, description: "Despite its weak strength, this creature is capable of casting spells to eliminate darkness." }, { id: 429, name: "Goddess of Whim", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 950, def: 700, stars: ["Sun", "Uranus"], password: "67959180", starchips: 999999, description: "A shy goddess that seems to spend the majority of her time sleeping." }, { id: 430, name: "Water Magician", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1400, def: 1e3, stars: ["Neptune", "Mercury"], password: "93343894", starchips: 120, description: "This creature surrounds opponents with water and envelops them in a sweeping attack." }, { id: 431, name: "Ice Water", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 1150, def: 900, stars: ["Neptune", "Moon"], password: "20848593", starchips: 55, description: "A very aggressive mermaid with spikes for attacking enemies." }, { id: 432, name: "Waterdragon Fairy", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 1100, def: 700, stars: ["Neptune", "Venus"], password: "66836598", starchips: 45, description: "A fairy that wanders the seas. Rumored to have the capabilities for summoning sea dragons." }, { id: 433, name: "Ancient Elf", kind: "monster", type: "Spellcaster", attribute: "Light", level: 4, atk: 1450, def: 1200, stars: ["Sun", "Pluto"], password: "93221206", starchips: 120, description: "This elf is rumored to have lived for thousands of years. He leads an army of spirits against his enemies." }, { id: 434, name: "Beautiful Beast Trainer", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 1750, def: 1500, stars: ["Jupiter", "Neptune"], password: "29616941", starchips: 260, description: "A rare female magic-user armed with a vicious whip." }, { id: 435, name: "Water Girl", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1250, def: 1e3, stars: ["Neptune", "Venus"], password: "55014050", starchips: 70, description: "A beautiful creature that flings icy arrows." }, { id: 436, name: "White Dolphin", kind: "monster", type: "Fish", attribute: "Water", level: 2, atk: 500, def: 400, stars: ["Neptune", "Jupiter"], password: "92409659", starchips: 20, description: "A white, horned dolphin that attacks by calling up tidal waves." }, { id: 437, name: "Deepsea Shark", kind: "monster", type: "Fish", attribute: "Water", level: 5, atk: 1900, def: 1600, stars: ["Neptune", "Mars"], password: "28593363", starchips: 350, description: "A violent shark that attacks anything in the sea." }, { id: 438, name: "Metal Fish", kind: "monster", type: "Machine", attribute: "Water", level: 5, atk: 1600, def: 1900, stars: ["Neptune", "Saturn"], password: "55998462", starchips: 350, description: "A steel fish armed with a sharp dorsal fin." }, { id: 439, name: "Bottom Dweller", kind: "monster", type: "Fish", attribute: "Water", level: 5, atk: 1650, def: 1700, stars: ["Neptune", "Sun"], password: "81386177", starchips: 290, description: "A beautiful swimmer with a very nasty temperament." }, { id: 440, name: "7 Colored Fish", kind: "monster", type: "Fish", attribute: "Water", level: 4, atk: 1800, def: 800, stars: ["Neptune", "Sun"], password: "23771716", starchips: 120, description: "A rare rainbow fish that is almost impossible to catch." }, { id: 441, name: "Mech Bass", kind: "monster", type: "Machine", attribute: "Water", level: 5, atk: 1800, def: 1500, stars: ["Neptune", "Venus"], password: "50176820", starchips: 290, description: "This creature carries a plasma cannon on its back." }, { id: 442, name: "Aqua Dragon", kind: "monster", type: "Sea Serpent", attribute: "Water", level: 6, atk: 2250, def: 1900, stars: ["Neptune", "Moon"], password: "86164529", starchips: 700, description: "A dragon that dwells in the sea. It is capable of spitting high-pressure blasts of water." }, { id: 443, name: "Sea King Dragon", kind: "monster", type: "Sea Serpent", attribute: "Water", level: 6, atk: 2e3, def: 1700, stars: ["Neptune", "Mercury"], password: "23659124", starchips: 1e3, description: "The king of the seas, this creature is protected by a solid shell and spits poisonous bubbles at its enemies." }, { id: 444, name: "Turu-Purun", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 450, def: 500, stars: ["Neptune", "Jupiter"], password: "59053232", starchips: 20, description: "A strange, one-eyed monster armed with a dangerous spear." }, { id: 445, name: "Guardian of the Sea", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1300, def: 1e3, stars: ["Neptune", "Mars"], password: "85448931", starchips: 80, description: "A merman warrior that attacks anyone who dares to pollute the sea." }, { id: 446, name: "Aqua Snake", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 1050, def: 900, stars: ["Neptune", "Saturn"], password: "12436646", starchips: 50, description: "A creature that drowns its opponents by mesmerizing them with the ball on the end of its tail." }, { id: 447, name: "Giant Red Seasnake", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1800, def: 800, stars: ["Neptune", "Sun"], password: "58831685", starchips: 120, description: "A sea serpent that bites anything that passes nearby." }, { id: 448, name: "Spike Seadra", kind: "monster", type: "Sea Serpent", attribute: "Water", level: 5, atk: 1600, def: 1300, stars: ["Pluto", "Mercury"], password: "85326399", starchips: 180, description: "Using the spikes sprouting from its body, this creature stabs its opponents and floods them with electricity." }, { id: 449, name: "30,000-Year White Turtle", kind: "monster", type: "Aqua", attribute: "Water", level: 5, atk: 1250, def: 2100, stars: ["Neptune", "Moon"], password: "11714098", starchips: 290, description: "A massive and well-protected giant turtle that has lived over 30000 years." }, { id: 450, name: "Kappa Avenger", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 1200, def: 900, stars: ["Neptune", "Venus"], password: "48109103", starchips: 60, description: "An amphibian sworn to avenge the death of its brothers." }, { id: 451, name: "Kanikabuto", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 650, def: 900, stars: ["Neptune", "Saturn"], password: "84103702", starchips: 30, description: "A crab monster with two massive scissors for cutting up enemies." }, { id: 452, name: "Zarigun", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 600, def: 700, stars: ["Neptune", "Mercury"], password: "10598400", starchips: 30, description: "A newly evolved crayfish with sharp scissors for clipping the enemy." }, { id: 453, name: "Millennium Golem", kind: "monster", type: "Rock", attribute: "Earth", level: 6, atk: 2e3, def: 2200, stars: ["Uranus", "Jupiter"], password: "47986555", starchips: 800, description: "A golem that has protected treasure for nearly a millennium." }, { id: 454, name: "Destroyer Golem", kind: "monster", type: "Rock", attribute: "Earth", level: 4, atk: 1500, def: 1e3, stars: ["Uranus", "Sun"], password: "73481154", starchips: 100, description: "A golem with a massive right hand for crushing its victims." }, { id: 455, name: "Barrel Rock", kind: "monster", type: "Rock", attribute: "Earth", level: 4, atk: 1e3, def: 1300, stars: ["Uranus", "Moon"], password: "10476868", starchips: 80, description: "A monster that charges into enemies firing a pair of cannons mounted on its shoulders." }, { id: 456, name: "Minomushi Warrior", kind: "monster", type: "Rock", attribute: "Earth", level: 4, atk: 1300, def: 1200, stars: ["Uranus", "Venus"], password: "46864967", starchips: 100, description: "A rock warrior that wields a very heavy sword carved from stone." }, { id: 457, name: "Stone Ghost", kind: "monster", type: "Rock", attribute: "Earth", level: 4, atk: 1200, def: 1e3, stars: ["Uranus", "Mercury"], password: "72269672", starchips: 70, description: "A creature that erupts with anger, resulting in a crushing rain of boulders." }, { id: 458, name: "Kaminari Attack", kind: "monster", type: "Thunder", attribute: "Wind", level: 5, atk: 1900, def: 1400, stars: ["Pluto", "Venus"], password: "9653271", starchips: 290, description: "A monster that judges wrong-doers and punishes them appropriately." }, { id: 459, name: "Tripwire Beast", kind: "monster", type: "Thunder", attribute: "Earth", level: 4, atk: 1200, def: 1300, stars: ["Pluto", "Saturn"], password: "45042329", starchips: 100, description: "This creature attacks enemies with electromagnetic waves." }, { id: 460, name: "Bolt Escargot", kind: "monster", type: "Thunder", attribute: "Water", level: 5, atk: 1400, def: 1500, stars: ["Pluto", "Jupiter"], password: "12146024", starchips: 180, description: "This creature spits a gooey substance that robs enemies of mobility and then stuns them with electric shocks." }, { id: 461, name: "Bolt Penguin", kind: "monster", type: "Thunder", attribute: "Water", level: 3, atk: 1100, def: 800, stars: ["Pluto", "Moon"], password: "48531733", starchips: 50, description: "A monster with a pair of electric whips instead of arms." }, { id: 462, name: "The Immortal of Thunder", kind: "monster", type: "Thunder", attribute: "Light", level: 4, atk: 1500, def: 1300, stars: ["Pluto", "Sun"], password: "84926738", starchips: 160, description: "A creature that attacks enemies with thunderbolts." }, { id: 463, name: "Electric Snake", kind: "monster", type: "Thunder", attribute: "Light", level: 3, atk: 800, def: 900, stars: ["Pluto", "Mars"], password: "11324436", starchips: 40, description: "A serpent with a tail for storing electricity." }, { id: 464, name: "Wing Eagle", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 5, atk: 1800, def: 1500, stars: ["Saturn", "Mercury"], password: "47319141", starchips: 290, description: "A hunter of the skies that has never missed a target." }, { id: 465, name: "Punished Eagle", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 6, atk: 2100, def: 1800, stars: ["Saturn", "Pluto"], password: "74703140", starchips: 550, description: "A judge of the skies that delivers a sentence with its punishing silver-white claws." }, { id: 466, name: "Skull Red Bird", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1550, def: 1200, stars: ["Saturn", "Sun"], password: "10202894", starchips: 140, description: "This monster swoops down and attacks with a rain of knives stored in its wings." }, { id: 467, name: "Crimson Sunbird", kind: "monster", type: "Winged Beast", attribute: "Fire", level: 6, atk: 2300, def: 1800, stars: ["Mars", "Mercury"], password: "46696593", starchips: 700, description: "A monster burning with crimson flames and capable of delivering a rain of sparks by flapping its wings." }, { id: 468, name: "Queen Bird", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 5, atk: 1200, def: 2e3, stars: ["Saturn", "Moon"], password: "73081602", starchips: 260, description: "A creature that attacks its enemies with its large beak." }, { id: 469, name: "Armed Ninja", kind: "monster", type: "Warrior", attribute: "Earth", level: 1, atk: 300, def: 300, stars: ["Neptune", "Mars"], password: "9076207", starchips: 15, description: "A blue ninja that attacks with a large sickle and spiked feet." }, { id: 470, name: "Magical Ghost", kind: "monster", type: "Zombie", attribute: "Dark", level: 4, atk: 1300, def: 1400, stars: ["Moon", "Pluto"], password: "46474915", starchips: 140, description: "This creature casts a spell of terror and confusion just before attacking its enemies." }, { id: 471, name: "Soul Hunter", kind: "monster", type: "Fiend", attribute: "Dark", level: 6, atk: 2200, def: 1800, stars: ["Moon", "Jupiter"], password: "72869010", starchips: 800, description: "This clown feeds the life force of its enemies to a monstrous lizard." }, { id: 472, name: "Air Eater", kind: "monster", type: "Fiend", attribute: "Wind", level: 6, atk: 2100, def: 1600, stars: ["Moon", "Saturn"], password: "8353769", starchips: 1e3, description: "A monster that suffocates its enemy by feeding on the surrounding air supply." }, { id: 473, name: "Vermillion Sparrow", kind: "monster", type: "Pyro", attribute: "Fire", level: 5, atk: 1900, def: 1500, stars: ["Mars", "Venus"], password: "35752363", starchips: 320, description: "A fiery warrior creature that unleashes intense heat from its body." }, { id: 474, name: "Sea Kamen", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1100, def: 1300, stars: ["Neptune", "Sun"], password: "71746462", starchips: 120, description: "A cruel monster that slices up enemies with its sharp claws." }, { id: 475, name: "Sinister Serpent", kind: "monster", type: "Reptile", attribute: "Water", level: 1, atk: 300, def: 250, stars: ["Neptune", "Jupiter"], password: "8131171", starchips: 10, description: "A flying poison snake that is not very good at maneuvering on the ground." }, { id: 476, name: "Ganigumo", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 600, def: 800, stars: ["Jupiter", "Sun"], password: "34536276", starchips: 30, description: "A spider armed with scissors to attack anything that it traps in its web." }, { id: 477, name: "Alinsection", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 950, def: 700, stars: ["Jupiter", "Moon"], password: "70924884", starchips: 35, description: "A stag beetle monster with saw-toothed horn and arms." }, { id: 478, name: "Insect Soldiers of the Sky", kind: "monster", type: "Insect", attribute: "Wind", level: 3, atk: 1e3, def: 800, stars: ["Saturn", "Neptune"], password: "7019529", starchips: 45, description: "Insect soldiers that attack in swarms." }, { id: 479, name: "Cockroach Knight", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 800, def: 900, stars: ["Jupiter", "Venus"], password: "33413638", starchips: 999999, description: "A cockroach warrior that hides in small spaces and emerges to attack enemies." }, { id: 480, name: "Kuwagata a", kind: "monster", type: "Insect", attribute: "Earth", level: 4, atk: 1250, def: 1e3, stars: ["Jupiter", "Mercury"], password: "60802233", starchips: 70, description: "A violent stag beetle with a razor-like cutter." }, { id: 481, name: "Burglar", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 850, def: 800, stars: ["Jupiter", "Uranus"], password: "6297941", starchips: 35, description: "A clever mouse with a sharpened left claw." }, { id: 482, name: "Pragtical", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 5, atk: 1900, def: 1500, stars: ["Uranus", "Neptune"], password: "33691040", starchips: 320, description: "A very dangerous monster with spikes on its head and tail." }, { id: 483, name: "Garvas", kind: "monster", type: "Beast", attribute: "Earth", level: 6, atk: 2e3, def: 1700, stars: ["Jupiter", "Pluto"], password: "69780745", starchips: 1e3, description: "A malevolent creature that resembles a winged lion." }, { id: 484, name: "Ameba", kind: "monster", type: "Aqua", attribute: "Water", level: 1, atk: 300, def: 350, stars: ["Neptune", "Moon"], password: "95174353", starchips: 15, description: "A monster that envelops an enemy and slowly digests it." }, { id: 485, name: "Korogashi", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 550, def: 400, stars: ["Jupiter", "Neptune"], password: "32569498", starchips: 20, description: "This creature rolls massive objects to crush its enemies." }, { id: 486, name: "Boo Koo", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 2, atk: 650, def: 500, stars: ["Sun", "Jupiter"], password: "68963107", starchips: 25, description: "A book wizard with page after page of potent spells." }, { id: 487, name: "Flower Wolf", kind: "monster", type: "Beast", attribute: "Earth", level: 5, atk: 1800, def: 1400, stars: ["Jupiter", "Sun"], password: "95952802", starchips: 260, description: "A beast covered in flowers from head to toe." }, { id: 488, name: "Rainbow Flower", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 400, def: 500, stars: ["Jupiter", "Moon"], password: "21347810", starchips: 20, description: "A flower creature with rainbow-colored blossoms that lure an enemy into its waiting jaws." }, { id: 489, name: "Barrel Lily", kind: "monster", type: "Plant", attribute: "Earth", level: 3, atk: 1100, def: 600, stars: ["Jupiter", "Venus"], password: "67841515", starchips: 40, description: "A dangerous flower that fires pollen projectiles." }, { id: 490, name: "Needle Ball", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 750, def: 700, stars: ["Moon", "Uranus"], password: "94230224", starchips: 30, description: "A ball covered in sharp needles. Usually rains down on enemies in a group." }, { id: 491, name: "Peacock", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 5, atk: 1700, def: 1500, stars: ["Jupiter", "Mercury"], password: "20624263", starchips: 260, description: "A beautiful peacock- like creature that fires its feathers at opponents." }, { id: 492, name: "Hoshiningen", kind: "monster", type: "Fairy", attribute: "Light", level: 2, atk: 500, def: 700, stars: ["Sun", "Neptune"], password: "67629977", starchips: 25, description: "Trailed by a beautiful tail, this shooting star inflicts damage when it hits an enemy." }, { id: 493, name: "Maha Vailo", kind: "monster", type: "Spellcaster", attribute: "Light", level: 5, atk: 1550, def: 1400, stars: ["Sun", "Venus"], password: "93013676", starchips: 180, description: "A wizard dressed in blue who is usually found meditating." }, { id: 494, name: "Rainbow Marine Mermaid", kind: "monster", type: "Fish", attribute: "Water", level: 5, atk: 1550, def: 1700, stars: ["Neptune", "Venus"], password: "29402771", starchips: 260, description: "An unusual mermaid that appears whenever a rainbow bridges the sky." }, { id: 495, name: "Musician King", kind: "monster", type: "Spellcaster", attribute: "Light", level: 5, atk: 1750, def: 1500, stars: ["Sun", "Mars"], password: "56907389", starchips: 260, description: "A fantastic guitar player that attacks enemies with ultrasonic emissions." }, { id: 496, name: "Wilmee", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1e3, def: 1200, stars: ["Jupiter", "Uranus"], password: "92391084", starchips: 70, description: "A ferocious rabbit with sharp claws." }, { id: 497, name: "Yado Karu", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 900, def: 1700, stars: ["Neptune", "Mercury"], password: "29380133", starchips: 120, description: "A hermit crab with the head of a dragon." }, { id: 498, name: "Morinphen", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 1550, def: 1300, stars: ["Moon", "Neptune"], password: "55784832", starchips: 160, description: "A strange fiend with long arms and razor-sharp talons." }, { id: 499, name: "Kattapillar", kind: "monster", type: "Insect", attribute: "Earth", level: 1, atk: 250, def: 300, stars: ["Jupiter", "Neptune"], password: "81179446", starchips: 999999, description: "Attacks by blowing webs at its enemies. Nobody knows what the final form of this insect might be." }, { id: 500, name: "Dragon Seeker", kind: "monster", type: "Fiend", attribute: "Dark", level: 6, atk: 2e3, def: 2100, stars: ["Moon", "Mercury"], password: "28563545", starchips: 700, description: "A fearsome monster sent from the netherworld to destroy dragons." }, { id: 501, name: "Man-eater Bug", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 450, def: 600, stars: ["Jupiter", "Pluto"], password: "54652250", starchips: 20, description: "A creature that slices and dices with its scissors and feeds off its victims." }, { id: 502, name: "D. Human", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1300, def: 1100, stars: ["Uranus", "Mars"], password: "81057959", starchips: 120, description: "Gifted with the power of dragons, this warrior wields a sword created from a dragon's fang." }, { id: 503, name: "Turtle Raccoon", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 700, def: 900, stars: ["Jupiter", "Sun"], password: "17441953", starchips: 35, description: "A fox-like creature with a protective shell." }, { id: 504, name: "Fungi of the Musk", kind: "monster", type: "Fiend", attribute: "Dark", level: 1, atk: 400, def: 300, stars: ["Jupiter", "Moon"], password: "53830602", starchips: 15, description: "A monster that leaks acid from its pores to melt anything that touches its skin." }, { id: 505, name: "Prisman", kind: "monster", type: "Rock", attribute: "Light", level: 3, atk: 800, def: 1e3, stars: ["Uranus", "Jupiter"], password: "80234301", starchips: 45, description: "A clear crystal that focuses light to create a powerful laser beam." }, { id: 506, name: "Gale Dogra", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 650, def: 600, stars: ["Jupiter", "Venus"], password: "16229315", starchips: 25, description: "A huge moth that generates a whirlwind containing poison dust." }, { id: 507, name: "Crazy Fish", kind: "monster", type: "Fish", attribute: "Water", level: 4, atk: 1600, def: 1200, stars: ["Neptune", "Jupiter"], password: "53713014", starchips: 160, description: "A flying fish with a sharp head for piercing targets." }, { id: 508, name: "Cyber Saurus", kind: "monster", type: "Machine", attribute: "Earth", level: 5, atk: 1800, def: 1400, stars: ["Uranus", "Sun"], password: "89112729", starchips: 260, description: "A mechanical dinosaur equipped with a beam cannon." }, { id: 509, name: "Bracchio-raidus", kind: "monster", type: "Dinosaur", attribute: "Water", level: 6, atk: 2200, def: 2e3, stars: ["Uranus", "Moon"], password: "16507828", starchips: 800, description: "A colossal dinosaur that stomps on anything that wanders into its path." }, { id: 510, name: "Laughing Flower", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 900, def: 500, stars: ["Jupiter", "Mercury"], password: "42591472", starchips: 30, description: "A laughing flower whose chuckles can drive an enemy mad." }, { id: 511, name: "Bean Soldier", kind: "monster", type: "Plant", attribute: "Earth", level: 4, atk: 1400, def: 1300, stars: ["Jupiter", "Uranus"], password: "84990171", starchips: 140, description: "A plant warrior that attacks with a combination of sword-swings and pea projectiles." }, { id: 512, name: "Cannon Soldier", kind: "monster", type: "Machine", attribute: "Dark", level: 4, atk: 1400, def: 1300, stars: ["Moon", "Mars"], password: "11384280", starchips: 140, description: "A highly destructive machine armed with a powerful cannon." }, { id: 513, name: "Guardian of the Throne Room", kind: "monster", type: "Machine", attribute: "Light", level: 5, atk: 1650, def: 1600, stars: ["Sun", "Saturn"], password: "47879985", starchips: 260, description: "A sentry robot armed with homing rockets for guarding throne rooms from intruders." }, { id: 514, name: "Brave Scizzar", kind: "monster", type: "Machine", attribute: "Dark", level: 4, atk: 1300, def: 1e3, stars: ["Moon", "Jupiter"], password: "74277583", starchips: 80, description: "A creature capable of manipulating several scissors with definite results." }, { id: 515, name: "The Statue of Easter Island", kind: "monster", type: "Rock", attribute: "Earth", level: 4, atk: 1100, def: 1400, stars: ["Uranus", "Venus"], password: "10262698", starchips: 100, description: "A massive stone idol from Easter Island that fires laser rings from its mouth." }, { id: 516, name: "Muka Muka", kind: "monster", type: "Rock", attribute: "Earth", level: 2, atk: 600, def: 300, stars: ["Uranus", "Mercury"], password: "46657337", starchips: 20, description: "A monster that angers an opponent to the point that the enemy goes berserk." }, { id: 517, name: "Sand Stone", kind: "monster", type: "Rock", attribute: "Earth", level: 5, atk: 1300, def: 1600, stars: ["Uranus", "Mars"], password: "73051941", starchips: 180, description: "Appears from underground and attacks with long, snake-like tentacles." }, { id: 518, name: "Boulder Tortoise", kind: "monster", type: "Aqua", attribute: "Earth", level: 6, atk: 1450, def: 2200, stars: ["Uranus", "Neptune"], password: "9540040", starchips: 400, description: "A stone turtle with a very high defense factor." }, { id: 519, name: "Fire Kraken", kind: "monster", type: "Aqua", attribute: "Fire", level: 5, atk: 1600, def: 1500, stars: ["Mars", "Saturn"], password: "46534755", starchips: 230, description: "A fiery squid that can maintain its flames underwater." }, { id: 520, name: "Turtle Bird", kind: "monster", type: "Aqua", attribute: "Water", level: 6, atk: 1900, def: 1700, stars: ["Saturn", "Mars"], password: "72929454", starchips: 400, description: "A rare flying turtle that inhabits the sea." }, { id: 521, name: "Skullbird", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 6, atk: 1900, def: 1700, stars: ["Saturn", "Venus"], password: "8327462", starchips: 400, description: "The breath from this bird robs creatures of their life force." }, { id: 522, name: "Monstrous Bird", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 6, atk: 2e3, def: 1900, stars: ["Saturn", "Mercury"], password: "35712107", starchips: 550, description: "A huge bird known for its sharp dive attacks." }, { id: 523, name: "The Bistro Butcher", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1800, def: 1e3, stars: ["Moon", "Saturn"], password: "71107816", starchips: 160, description: "Defeated enemies serve as ingredients for this gourmet monster." }, { id: 524, name: "Star Boy", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 550, def: 500, stars: ["Neptune", "Mars"], password: "8201910", starchips: 20, description: "An extraterrestrial life form that loves living in water." }, { id: 525, name: "Spirit of the Mountain", kind: "monster", type: "Spellcaster", attribute: "Earth", level: 5, atk: 1300, def: 1800, stars: ["Uranus", "Jupiter"], password: "34690519", starchips: 230, description: "Music from this creature's flute can drain an enemy's willpower." }, { id: 526, name: "Neck Hunter", kind: "monster", type: "Fiend", attribute: "Dark", level: 6, atk: 1750, def: 1900, stars: ["Moon", "Uranus"], password: "70084224", starchips: 400, description: "Armed with a huge sickle, this monster can fire beams from its large eyes." }, { id: 527, name: "Milus Radiant", kind: "monster", type: "Beast", attribute: "Earth", level: 1, atk: 300, def: 250, stars: ["Jupiter", "Neptune"], password: "7489323", starchips: 10, description: "Often mistaken as a cute pet, this creature is a very dangerous beast." }, { id: 528, name: "Togex", kind: "monster", type: "Beast", attribute: "Earth", level: 5, atk: 1600, def: 1800, stars: ["Uranus", "Sun"], password: "33878931", starchips: 320, description: "A very fast monster that rolls up and rams its enemies." }, { id: 529, name: "Flame Cerebrus", kind: "monster", type: "Pyro", attribute: "Fire", level: 6, atk: 2100, def: 1800, stars: ["Mars", "Pluto"], password: "60862676", starchips: 550, description: "A flaming beast that is lethal to the touch." }, { id: 530, name: "Eldeen", kind: "monster", type: "Spellcaster", attribute: "Light", level: 3, atk: 950, def: 1e3, stars: ["Mercury", "Moon"], password: "6367785", starchips: 50, description: "Uses a wand to cast various spells against an enemy." }, { id: 531, name: "Mystical Sand", kind: "monster", type: "Rock", attribute: "Earth", level: 6, atk: 2100, def: 1700, stars: ["Mercury", "Saturn"], password: "32751480", starchips: 500, description: "Turns enemies to stone and crushes them to dust." }, { id: 532, name: "Gemini Elf", kind: "monster", type: "Spellcaster", attribute: "Earth", level: 4, atk: 1900, def: 900, stars: ["Sun", "Uranus"], password: "69140098", starchips: 160, description: "Elf twins that attack an enemy from opposite sides." }, { id: 533, name: "Kwagar Hercules", kind: "monster", type: "Insect", attribute: "Earth", level: 6, atk: 1900, def: 1700, stars: ["Jupiter", "Sun"], password: "95144193", starchips: 400, description: "An insect monster with the jaws of a stag beetle and the horn of a beetle." }, { id: 534, name: "Minar", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 850, def: 750, stars: ["Moon", "Neptune"], password: "32539892", starchips: 35, description: "A monster with four highly dexterous arms for executing separate attacks." }, { id: 535, name: "Kamakiriman", kind: "monster", type: "Insect", attribute: "Earth", level: 4, atk: 1150, def: 1400, stars: ["Jupiter", "Moon"], password: "68928540", starchips: 100, description: "A man-shaped mantis with two razor-sharp scythes." }, { id: 536, name: "Mechaleon", kind: "monster", type: "Reptile", attribute: "Water", level: 2, atk: 800, def: 600, stars: ["Neptune", "Saturn"], password: "94412545", starchips: 30, description: "A chameleon-like monster that can hide anywhere by changing colors." }, { id: 537, name: "Mega Thunderball", kind: "monster", type: "Thunder", attribute: "Wind", level: 2, atk: 750, def: 600, stars: ["Pluto", "Mercury"], password: "21817254", starchips: 30, description: "Rolls along the ground releasing bolts of electricity to attack its enemies." }, { id: 538, name: "Niwatori", kind: "monster", type: "Winged Beast", attribute: "Earth", level: 3, atk: 900, def: 800, stars: ["Jupiter", "Venus"], password: "7805359", starchips: 40, description: "Swallows enemies whole and uses their essence as energy." }, { id: 539, name: "Corroding Shark", kind: "monster", type: "Zombie", attribute: "Dark", level: 3, atk: 1100, def: 700, stars: ["Moon", "Pluto"], password: "34290067", starchips: 45, description: "A zombie shark that wanders the ocean depths, cursing any that dare cross its path." }, { id: 540, name: "Skelengel", kind: "monster", type: "Fairy", attribute: "Light", level: 2, atk: 900, def: 400, stars: ["Sun", "Pluto"], password: "60694662", starchips: 30, description: "A phantom fairy that fires countless arrows at anything that harbors an urge to attack." }, { id: 541, name: "Hane-Hane", kind: "monster", type: "Beast", attribute: "Earth", level: 2, atk: 450, def: 500, stars: ["Saturn", "Pluto"], password: "7089711", starchips: 999999, description: "This creature blocks enemy movement with gale-force winds and attacks with a massive battle axe." }, { id: 542, name: "Misairuzame", kind: "monster", type: "Fish", attribute: "Water", level: 5, atk: 1400, def: 1600, stars: ["Neptune", "Sun"], password: "33178416", starchips: 200, description: "A rocket-launching fish protected by thorny spikes." }, { id: 543, name: "Tongyo", kind: "monster", type: "Fish", attribute: "Water", level: 4, atk: 1350, def: 800, stars: ["Neptune", "Moon"], password: "69572024", starchips: 60, description: "This creature is powered by the life force of the fishes it captures with its long tongue." }, { id: 544, name: "Dharma Cannon", kind: "monster", type: "Machine", attribute: "Dark", level: 2, atk: 900, def: 500, stars: ["Moon", "Mercury"], password: "96967123", starchips: 30, description: "A highly accurate mechanical monster covered with large- caliber cannons." }, { id: 545, name: "Skelgon", kind: "monster", type: "Zombie", attribute: "Dark", level: 6, atk: 1700, def: 1900, stars: ["Moon", "Pluto"], password: "32355828", starchips: 999999, description: "A skeletal zombie dragon that is capable of flying across the skies." }, { id: 546, name: "Wow Warrior", kind: "monster", type: "Fish", attribute: "Water", level: 4, atk: 1250, def: 900, stars: ["Neptune", "Mars"], password: "69750536", starchips: 60, description: "A massive beast of a fish with arms, legs, and razor-sharp teeth." }, { id: 547, name: "Griggle", kind: "monster", type: "Plant", attribute: "Earth", level: 1, atk: 350, def: 300, stars: ["Jupiter", "Mercury"], password: "95744531", starchips: 15, description: "This monster spins about its enemy launching blinding leaves and painful seeds." }, { id: 548, name: "Bone Mouse", kind: "monster", type: "Zombie", attribute: "Dark", level: 1, atk: 400, def: 300, stars: ["Moon", "Pluto"], password: "21239280", starchips: 15, description: "A zombie rat that hunts felines." }, { id: 549, name: "Frog The Jam", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 700, def: 500, stars: ["Neptune", "Jupiter"], password: "68638985", starchips: 25, description: "A slime creature with a frog's head that croaks as it attacks." }, { id: 550, name: "Behegon", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1350, def: 1e3, stars: ["Neptune", "Saturn"], password: "94022093", starchips: 80, description: "A strange sea serpent with a massive mouth lined with huge fangs." }, { id: 551, name: "Dark Elf", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 4, atk: 2e3, def: 800, stars: ["Mercury", "Jupiter"], password: "21417692", starchips: 160, description: "A wicked elf that just loves to engage in battle." }, { id: 552, name: "Winged Dragon #2", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1200, def: 1e3, stars: ["Saturn", "Neptune"], password: "57405307", starchips: 70, description: "Creates powerful tornadoes with its huge wings." }, { id: 553, name: "Mushroom Man #2", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1250, def: 800, stars: ["Jupiter", "Uranus"], password: "93900406", starchips: 55, description: "A fully grown Mushroom Man with an increased attack factor." }, { id: 554, name: "Lava Battleguard", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 1550, def: 1800, stars: ["Mercury", "Mars"], password: "20394040", starchips: 999999, description: "This brother of Swamp Battleguard may not be powerful, but is pretty good on defense." }, { id: 555, name: "Tyhone #2", kind: "monster", type: "Dragon", attribute: "Fire", level: 6, atk: 1700, def: 1900, stars: ["Mars", "Uranus"], password: "56789759", starchips: 999999, description: "A crimson dragon that spits fireballs at its enemies." }, { id: 556, name: "The Wandering Doomed", kind: "monster", type: "Zombie", attribute: "Dark", level: 2, atk: 800, def: 600, stars: ["Moon", "Pluto"], password: "93788854", starchips: 30, description: "A monster that aimlessly wanders in search of enemies." }, { id: 557, name: "Steel Ogre Grotto #1", kind: "monster", type: "Machine", attribute: "Earth", level: 5, atk: 1400, def: 1800, stars: ["Moon", "Mars"], password: "29172562", starchips: 260, description: "A steel idol worshipped in the Land of Machines." }, { id: 558, name: "Pot the Trick", kind: "monster", type: "Rock", attribute: "Earth", level: 2, atk: 400, def: 400, stars: ["Moon", "Jupiter"], password: "55567161", starchips: 20, description: "A not very reliable sorcerer's servant." }, { id: 559, name: "Oscillo Hero", kind: "monster", type: "Warrior", attribute: "Earth", level: 3, atk: 1250, def: 700, stars: ["Venus", "Sun"], password: "82065276", starchips: 50, description: "A strange warrior from another dimension." }, { id: 560, name: "Invader from Another Dimension", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 950, def: 1400, stars: ["Venus", "Mars"], password: "28450915", starchips: 80, description: "A creature that came from another galaxy." }, { id: 561, name: "Lesser Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 4, atk: 1200, def: 1e3, stars: ["Moon", "Saturn"], password: "55444629", starchips: 70, description: "A low-class, minor dragon incapable of breathing fire." }, { id: 562, name: "Needle Worm", kind: "monster", type: "Insect", attribute: "Earth", level: 2, atk: 750, def: 600, stars: ["Jupiter", "Pluto"], password: "81843628", starchips: 999999, description: "A larva with steel spikes to attack the unwary." }, { id: 563, name: "Wretched Ghost of the Attic", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 550, def: 400, stars: ["Mercury", "Uranus"], password: "17238333", starchips: 20, description: "A harmless creature usually found in the attic of any home." }, { id: 564, name: "Great Mammoth of Goldfine", kind: "monster", type: "Zombie", attribute: "Dark", level: 6, atk: 2200, def: 1800, stars: ["Moon", "Pluto"], password: "54622031", starchips: 800, description: "A very unusual skeletal zombie elephant with glowing gold bones." }, { id: 565, name: "Man-eating Black Shark", kind: "monster", type: "Fish", attribute: "Water", level: 5, atk: 2100, def: 1300, stars: ["Neptune", "Sun"], password: "80727036", starchips: 320, description: "A black shark that can detect almost any scent in the water." }, { id: 566, name: "Yormungarde", kind: "monster", type: "Reptile", attribute: "Earth", level: 3, atk: 1200, def: 900, stars: ["Neptune", "Moon"], password: "17115745", starchips: 60, description: "A very long snake that often appears in legends and myths." }, { id: 567, name: "Darkworld Thorns", kind: "monster", type: "Plant", attribute: "Earth", level: 3, atk: 1200, def: 900, stars: ["Moon", "Jupiter"], password: "43500484", starchips: 60, description: "A thorny plant found in the darklands that wraps itself around any unwary traveler." }, { id: 568, name: "Anthrosaurus", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 3, atk: 1e3, def: 850, stars: ["Uranus", "Moon"], password: "89904598", starchips: 45, description: "Man-like dinosaur lacking in strength, but with a high I.Q." }, { id: 569, name: "Drooling Lizard", kind: "monster", type: "Reptile", attribute: "Earth", level: 3, atk: 900, def: 800, stars: ["Neptune", "Venus"], password: "16353197", starchips: 40, description: "A blood-sucking snake in human form that attacks any living being that passes nearby." }, { id: 570, name: "Trakadon", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 3, atk: 1300, def: 800, stars: ["Uranus", "Venus"], password: "42348802", starchips: 60, description: "A tiger-striped dragon that is often seen racing across the wasteland with tremendous speed." }, { id: 571, name: "B. Dragon Jungle King", kind: "monster", type: "Dragon", attribute: "Earth", level: 6, atk: 2100, def: 1800, stars: ["Jupiter", "Neptune"], password: "89832901", starchips: 999999, description: "A jet-black dragon that inhabits the jungles and feeds on trees." }, { id: 572, name: "Empress Judge", kind: "monster", type: "Warrior", attribute: "Earth", level: 6, atk: 2100, def: 1700, stars: ["Uranus", "Venus"], password: "15237615", starchips: 500, description: "Empress of the Golden Kingdom. None may refuse her will." }, { id: 573, name: "Little D", kind: "monster", type: "Dinosaur", attribute: "Earth", level: 3, atk: 1100, def: 700, stars: ["Uranus", "Mercury"], password: "42625254", starchips: 45, description: "A very ferocious monster spawned from a T-Rex." }, { id: 574, name: "Witch of the Black Forest", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 4, atk: 1100, def: 1200, stars: ["Mercury", "Pluto"], password: "78010363", starchips: 80, description: "This forest-dwelling witch can see all with the eye on her forehead." }, { id: 575, name: "Ancient One of the Deep Forest", kind: "monster", type: "Beast", attribute: "Earth", level: 6, atk: 1800, def: 1900, stars: ["Jupiter", "Sun"], password: "14015067", starchips: 1e3, description: "A white goat that has inhabited the forest for ages. The creature is actually an elder of the woods." }, { id: 576, name: "Giant Scorpion of the Tundra", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 1100, def: 1e3, stars: ["Jupiter", "Moon"], password: "41403766", starchips: 60, description: "A rare scarlet scorpion that can be found in the tundra -- not in the desert." }, { id: 577, name: "Crow Goblin", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 5, atk: 1850, def: 1600, stars: ["Saturn", "Mars"], password: "77998771", starchips: 320, description: "A very wise, long-nosed goblin with supernatural powers." }, { id: 578, name: "Leo Wizard", kind: "monster", type: "Spellcaster", attribute: "Earth", level: 5, atk: 1350, def: 1200, stars: ["Mercury", "Neptune"], password: "4392470", starchips: 100, description: "A wizard with a black cape that is actually a talking lion disguised as a man." }, { id: 579, name: "Abyss Flower", kind: "monster", type: "Plant", attribute: "Earth", level: 2, atk: 750, def: 400, stars: ["Jupiter", "Venus"], password: "40387124", starchips: 25, description: "A rare flower that blooms in a pitch-dark abyss." }, { id: 580, name: "Patrol Robo", kind: "monster", type: "Machine", attribute: "Earth", level: 3, atk: 1100, def: 900, stars: ["Moon", "Uranus"], password: "76775123", starchips: 55, description: "A cutting-edge robot that eliminates intruders upon detection." }, { id: 581, name: "Takuhee", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1450, def: 1e3, stars: ["Saturn", "Sun"], password: "3170832", starchips: 120, description: "This bird is a precursor to disaster!!" }, { id: 582, name: "Dark Witch", kind: "monster", type: "Fairy", attribute: "Light", level: 5, atk: 1800, def: 1700, stars: ["Sun", "Neptune"], password: "35565537", starchips: 350, description: "A popular creature in mythology that delivers judgement with a sharp spear." }, { id: 583, name: "Weather Report", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 950, def: 1500, stars: ["Neptune", "Mercury"], password: "72053645", starchips: 120, description: "This creature is known to predict the weather with very little accuracy." }, { id: 584, name: "Binding Chain", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 1e3, def: 1100, stars: ["Sun", "Venus"], password: "8058240", starchips: 60, description: "This creature corners its enemies and seals away their power." }, { id: 585, name: "Mechanical Snail", kind: "monster", type: "Machine", attribute: "Dark", level: 3, atk: 800, def: 1e3, stars: ["Moon", "Neptune"], password: "34442949", starchips: 45, description: "A mechanically enhanced snail that is no faster than it used to be." }, { id: 586, name: "Greenkappa", kind: "monster", type: "Warrior", attribute: "Dark", level: 3, atk: 650, def: 900, stars: ["Moon", "Mercury"], password: "61831093", starchips: 30, description: "A creature that transforms into the image of its enemy and copies every offensive move." }, { id: 587, name: "Mon Larvas", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1300, def: 1400, stars: ["Jupiter", "Mercury"], password: "7225792", starchips: 140, description: "A highly evolved Larvas that is even more powerful than before." }, { id: 588, name: "Living Vase", kind: "monster", type: "Plant", attribute: "Earth", level: 3, atk: 900, def: 1100, stars: ["Jupiter", "Uranus"], password: "34320307", starchips: 55, description: "A living vase that blinds enemies with pollen and attacks with its sharp teeth." }, { id: 589, name: "Tentacle Plant", kind: "monster", type: "Plant", attribute: "Water", level: 2, atk: 500, def: 600, stars: ["Jupiter", "Pluto"], password: "60715406", starchips: 25, description: "Attacks a nearby opponent by reaching out with its blue vines." }, { id: 590, name: "Beaked Snake", kind: "monster", type: "Reptile", attribute: "Earth", level: 3, atk: 800, def: 900, stars: ["Neptune", "Jupiter"], password: "6103114", starchips: 40, description: "Wraps its coils around opponents and pecks them with its huge beak." }, { id: 591, name: "Morphing Jar", kind: "monster", type: "Rock", attribute: "Earth", level: 2, atk: 700, def: 600, stars: ["Uranus", "Neptune"], password: "33508719", starchips: 30, description: "A large jar that attacks nearby enemies by unleashing the monster it contains inside." }, { id: 592, name: "Muse-A", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 850, def: 900, stars: ["Sun", "Mars"], password: "69992868", starchips: 40, description: "A fairy of the arts and an excellent harp player." }, { id: 593, name: "Giant Turtle Who Feeds on Flames", kind: "monster", type: "Aqua", attribute: "Water", level: 5, atk: 1400, def: 1800, stars: ["Neptune", "Mars"], password: "96981563", starchips: 260, description: "A monster turtle with a crimson shell. It feeds on fire." }, { id: 594, name: "Rose Spectre of Dunn", kind: "monster", type: "Plant", attribute: "Dark", level: 6, atk: 2e3, def: 1800, stars: ["Moon", "Jupiter"], password: "32485271", starchips: 500, description: "A red rose possessed by a vile spirit that feeds on the life force of others to provide the flower with nourishment." }, { id: 595, name: "Fiend Refrection #1", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1300, def: 1400, stars: ["Venus", "Jupiter"], password: "68870276", starchips: 140, description: "Drags enemies into a mirror world." }, { id: 596, name: "Ghoul with an Appetite", kind: "monster", type: "Zombie", attribute: "Dark", level: 4, atk: 1600, def: 1200, stars: ["Moon", "Pluto"], password: "95265975", starchips: 160, description: "A monster that can eat all it wants but is never fulfilled." }, { id: 597, name: "Pale Beast", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1500, def: 1200, stars: ["Jupiter", "Neptune"], password: "21263083", starchips: 140, description: "With skin tinged a bluish white, this strange creature is a fearsome sight to behold." }, { id: 598, name: "Little Chimera", kind: "monster", type: "Beast", attribute: "Fire", level: 2, atk: 600, def: 550, stars: ["Saturn", "Moon"], password: "68658728", starchips: 25, description: "A monster created from an experimental attempt to graft wings on beasts." }, { id: 599, name: "Violent Rain", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1550, def: 800, stars: ["Neptune", "Mercury"], password: "94042337", starchips: 80, description: "A monster capable of bringing on sudden rain showers." }, { id: 600, name: "Key Mace #2", kind: "monster", type: "Fiend", attribute: "Dark", level: 4, atk: 1050, def: 1200, stars: ["Mercury", "Moon"], password: "20541432", starchips: 70, description: "Seals away the good in a soul to create a wicked being." }, { id: 601, name: "Tenderness", kind: "monster", type: "Fairy", attribute: "Light", level: 3, atk: 700, def: 1400, stars: ["Sun", "Jupiter"], password: "57935140", starchips: 60, description: "A cute fairy dedicated to bringing about eternal love." }, { id: 602, name: "Penguin Soldier", kind: "monster", type: "Aqua", attribute: "Water", level: 2, atk: 750, def: 500, stars: ["Neptune", "Mars"], password: "93920745", starchips: 25, description: "A low-class penguin soldier that attacks in a group." }, { id: 603, name: "Fairy Dragon", kind: "monster", type: "Dragon", attribute: "Wind", level: 4, atk: 1100, def: 1200, stars: ["Sun", "Saturn"], password: "20315854", starchips: 999999, description: "A beautiful and powerful dragon fairy." }, { id: 604, name: "Obese Marmot of Nefariousness", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 750, def: 800, stars: ["Moon", "Mars"], password: "56713552", starchips: 30, description: "An ill-mannered field mouse that chews on anything." }, { id: 605, name: "Liquid Beast", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 950, def: 800, stars: ["Neptune", "Saturn"], password: "93108297", starchips: 40, description: "A liquid life form that moves freely in water." }, { id: 606, name: "Twin Long Rods #2", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 850, def: 700, stars: ["Neptune", "Sun"], password: "29692206", starchips: 30, description: "An undersea creature that attacks with two whip-like tails." }, { id: 607, name: "Great Bill", kind: "monster", type: "Beast", attribute: "Earth", level: 4, atk: 1250, def: 1300, stars: ["Jupiter", "Sun"], password: "55691901", starchips: 100, description: "A monster with a massive maw that allows it to swallow an enemy whole." }, { id: 608, name: "Shining Friendship", kind: "monster", type: "Fairy", attribute: "Light", level: 4, atk: 1300, def: 1100, stars: ["Sun", "Uranus"], password: "82085619", starchips: 120, description: "The peacemaker among monsters." }, { id: 609, name: "Bladefly", kind: "monster", type: "Insect", attribute: "Wind", level: 2, atk: 600, def: 700, stars: ["Jupiter", "Moon"], password: "28470714", starchips: 30, description: "A monster fly that swoops down with sharp sword-like arms extended out front." }, { id: 610, name: "Electric Lizard", kind: "monster", type: "Thunder", attribute: "Earth", level: 3, atk: 850, def: 800, stars: ["Pluto", "Sun"], password: "55875323", starchips: 35, description: "A lizard that discharges electricity stored in its body." }, { id: 611, name: "Hiro's Shadow Scout", kind: "monster", type: "Fiend", attribute: "Dark", level: 2, atk: 650, def: 500, stars: ["Moon", "Saturn"], password: "81863068", starchips: 25, description: "A servant of fiends used primarily for scouting an area." }, { id: 612, name: "Lady of Faith", kind: "monster", type: "Spellcaster", attribute: "Light", level: 3, atk: 1100, def: 800, stars: ["Sun", "Pluto"], password: "17358176", starchips: 50, description: "Soothes the souls of others by chanting a mysterious spell." }, { id: 613, name: "Twin-headed Thunder Dragon", kind: "monster", type: "Thunder", attribute: "Light", level: 7, atk: 2800, def: 2100, stars: ["Pluto", "Moon"], password: "54752875", starchips: 1900, description: "A two-headed Thunder Dragon capable of powerful electric attacks." }, { id: 614, name: "Hunter Spider", kind: "monster", type: "Insect", attribute: "Earth", level: 5, atk: 1600, def: 1400, stars: ["Jupiter", "Venus"], password: "80141480", starchips: 200, description: "A hunter that uses its spider web to entrap its enemies." }, { id: 615, name: "Armored Starfish", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 850, def: 1400, stars: ["Neptune", "Moon"], password: "17535588", starchips: 70, description: "A bluish starfish with a solid hide capable of fending off attacks." }, { id: 616, name: "Hourglass of Courage", kind: "monster", type: "Fairy", attribute: "Light", level: 4, atk: 1100, def: 1200, stars: ["Sun", "Neptune"], password: "43530283", starchips: 80, description: "A fairy that controls the feelings of others, instilling them with bravery." }, { id: 617, name: "Marine Beast", kind: "monster", type: "Fish", attribute: "Water", level: 5, atk: 1700, def: 1600, stars: ["Neptune", "Mercury"], password: "29929832", starchips: 290, description: "A sea creature with sharp teeth that won't release a victim once they're locked on." }, { id: 618, name: "Warrior of Tradition", kind: "monster", type: "Warrior", attribute: "Earth", level: 6, atk: 1900, def: 1700, stars: ["Mercury", "Mars"], password: "56413937", starchips: 400, description: "A lady warrior drenched in the essence from a thousand battlefields." }, { id: 619, name: "Rock Spirit", kind: "monster", type: "Spellcaster", attribute: "Earth", level: 5, atk: 1650, def: 1900, stars: ["Uranus", "Mars"], password: "82818645", starchips: 350, description: "A clay idol representing a rock spirit. The creature has significant attack and defense factors." }, { id: 620, name: "Snakeyashi", kind: "monster", type: "Plant", attribute: "Earth", level: 4, atk: 1e3, def: 1200, stars: ["Jupiter", "Mercury"], password: "29802344", starchips: 70, description: "A creature made up of several snakes that attack separately in battle." }, { id: 621, name: "Succubus Knight", kind: "monster", type: "Warrior", attribute: "Dark", level: 5, atk: 1650, def: 1300, stars: ["Mercury", "Jupiter"], password: "55291359", starchips: 180, description: "A vile warrior wizard adept at casting doom-dealing spells." }, { id: 622, name: "Ill Witch", kind: "monster", type: "Spellcaster", attribute: "Light", level: 5, atk: 1600, def: 1500, stars: ["Sun", "Venus"], password: "81686058", starchips: 230, description: "Controls air currents and can generate a sudden gust of wind to blow away an opponent." }, { id: 623, name: "The Thing That Hides in the Mud", kind: "monster", type: "Rock", attribute: "Earth", level: 4, atk: 1200, def: 1300, stars: ["Uranus", "Jupiter"], password: "18180762", starchips: 100, description: "The appearance of this creature is preceded by the ground melting under an opponent's feet." }, { id: 624, name: "High Tide Gyojin", kind: "monster", type: "Aqua", attribute: "Water", level: 5, atk: 1650, def: 1300, stars: ["Neptune", "Mercury"], password: "54579801", starchips: 180, description: "An amphibian warrior that can easily navigate beneath the waters." }, { id: 625, name: "Fairy of the Fountain", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1600, def: 1100, stars: ["Neptune", "Venus"], password: "81563416", starchips: 140, description: "A fairy dedicated to protecting fountains from pollution." }, { id: 626, name: "Amazon of the Seas", kind: "monster", type: "Fish", attribute: "Water", level: 4, atk: 1300, def: 1400, stars: ["Neptune", "Mars"], password: "17968114", starchips: 140, description: "A mermaid sentry serving the Sea King and his kingdom." }, { id: 627, name: "Nekogal #2", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 6, atk: 1900, def: 2e3, stars: ["Jupiter", "Uranus"], password: "43352213", starchips: 550, description: "This fast creature can easily elude enemy attacks and counter them with its vicious claws." }, { id: 628, name: "Witch's Apprentice", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 2, atk: 550, def: 500, stars: ["Mercury", "Saturn"], password: "80741828", starchips: 999999, description: "An inexperienced witch who just started learning the mystic arts." }, { id: 629, name: "Armored Rat", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 950, def: 1100, stars: ["Jupiter", "Pluto"], password: "16246527", starchips: 55, description: "A rat that is protected by armor-like fur." }, { id: 630, name: "Ancient Lizard Warrior", kind: "monster", type: "Reptile", attribute: "Earth", level: 4, atk: 1400, def: 1100, stars: ["Neptune", "Saturn"], password: "43230671", starchips: 100, description: "A powerful, prehistoric lizard warrior." }, { id: 631, name: "Maiden of the Moonlight", kind: "monster", type: "Spellcaster", attribute: "Light", level: 4, atk: 1500, def: 1300, stars: ["Moon", "Venus"], password: "79629370", starchips: 160, description: "A lunar sorcerer that uses mystical spells to induce hallucinations." }, { id: 632, name: "Stone Ogre Grotto", kind: "monster", type: "Rock", attribute: "Earth", level: 5, atk: 1600, def: 1500, stars: ["Uranus", "Sun"], password: "15023985", starchips: 230, description: "A rock giant consisting of massive boulders." }, { id: 633, name: "Winged Egg of New Life", kind: "monster", type: "Fairy", attribute: "Light", level: 5, atk: 1400, def: 1700, stars: ["Sun", "Mars"], password: "42418084", starchips: 230, description: "A messenger of newborn life." }, { id: 634, name: "Night Lizard", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1150, def: 1300, stars: ["Neptune", "Jupiter"], password: "78402798", starchips: 120, description: "A green-scaled lizard warrior dedicated to protecting the sea." }, { id: 635, name: "Queen's Double", kind: "monster", type: "Warrior", attribute: "Earth", level: 1, atk: 350, def: 300, stars: ["Uranus", "Moon"], password: "5901497", starchips: 15, description: "Not very useful double of a queen." }, { id: 636, name: "Blue-winged Crown", kind: "monster", type: "Winged Beast", attribute: "Wind", level: 4, atk: 1600, def: 1200, stars: ["Saturn", "Venus"], password: "41396436", starchips: 160, description: "A bird that glows with blue flames and has a head of hair shaped like a crown." }, { id: 637, name: "Trent", kind: "monster", type: "Plant", attribute: "Earth", level: 5, atk: 1500, def: 1800, stars: ["Jupiter", "Sun"], password: "78780140", starchips: 290, description: "A protector of the forest, this massive tree continues to grow." }, { id: 638, name: "Queen of Autumn Leaves", kind: "monster", type: "Plant", attribute: "Earth", level: 5, atk: 1800, def: 1500, stars: ["Jupiter", "Moon"], password: "4179849", starchips: 290, description: "Queen of the Tree Spirit who is embraced by brilliant autumn leaves." }, { id: 639, name: "Amphibious Bugroth", kind: "monster", type: "Aqua", attribute: "Water", level: 5, atk: 1850, def: 1300, stars: ["Neptune", "Sun"], password: "40173854", starchips: 230, description: "A Bugroth unit modified for underwater warfare." }, { id: 640, name: "Acid Crawler", kind: "monster", type: "Insect", attribute: "Earth", level: 3, atk: 900, def: 700, stars: ["Jupiter", "Venus"], password: "77568553", starchips: 999999, description: "A gigantic caterpillar that spits acid capable of melting almost anything." }, { id: 641, name: "Invader of the Throne", kind: "monster", type: "Warrior", attribute: "Earth", level: 5, atk: 1350, def: 1700, stars: ["Uranus", "Venus"], password: "3056267", starchips: 200, description: "A scheming queen who covets the king's throne during his absence." }, { id: 642, name: "Mystical Sheep #1", kind: "monster", type: "Beast", attribute: "Earth", level: 3, atk: 1150, def: 900, stars: ["Venus", "Saturn"], password: "30451366", starchips: 55, description: "A black-haired sheep that is capable of sorcery." }, { id: 643, name: "Disk Magician", kind: "monster", type: "Machine", attribute: "Dark", level: 4, atk: 1350, def: 1e3, stars: ["Moon", "Uranus"], password: "76446915", starchips: 80, description: "A creature that hides in a saucer and appears only to attack enemies." }, { id: 644, name: "Flame Viper", kind: "monster", type: "Pyro", attribute: "Earth", level: 2, atk: 400, def: 450, stars: ["Mars", "Pluto"], password: "2830619", starchips: 20, description: "A very swift, fire-breathing viper." }, { id: 645, name: "Royal Guard", kind: "monster", type: "Machine", attribute: "Earth", level: 6, atk: 1900, def: 2200, stars: ["Uranus", "Mercury"], password: "39239728", starchips: 700, description: "Mechanical soldier with a mind of its own. Originally created to protect members of the royal family." }, { id: 646, name: "Gruesome Goo", kind: "monster", type: "Aqua", attribute: "Water", level: 3, atk: 1300, def: 700, stars: ["Neptune", "Moon"], password: "65623423", starchips: 55, description: "Looks like any other slime, but definitely much more powerful!" }, { id: 647, name: "Hyosube", kind: "monster", type: "Aqua", attribute: "Water", level: 4, atk: 1500, def: 900, stars: ["Neptune", "Venus"], password: "2118022", starchips: 120, description: "This amphibian creature boasts a high attack factor, but not much of one for defense." }, { id: 648, name: "Machine Attacker", kind: "monster", type: "Machine", attribute: "Earth", level: 5, atk: 1600, def: 1300, stars: ["Moon", "Neptune"], password: "38116136", starchips: 180, description: "A machine designed to blitz its enemies." }, { id: 649, name: "Hibikime", kind: "monster", type: "Warrior", attribute: "Earth", level: 4, atk: 1450, def: 1e3, stars: ["Mercury", "Uranus"], password: "64501875", starchips: 120, description: "Confuses enemy monsters with noise that is harsh to the ears." }, { id: 650, name: "Whiptail Crow", kind: "monster", type: "Fiend", attribute: "Dark", level: 5, atk: 1650, def: 1600, stars: ["Moon", "Mercury"], password: "91996584", starchips: 260, description: "Attacks from the skies with a whip-like tail." }, { id: 651, name: "Kunai with Chain", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "37390589", starchips: 800, description: "A boomerang featuring the effects of two cards: the Legendary Sword and the Sword of Dark Destruction." }, { id: 652, name: "Magical Labyrinth", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "64389297", starchips: 10, description: "A card for boosting the power of the Labyrinth Wall." }, { id: 653, name: "Warrior Elimination", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "90873992", starchips: 999999, description: "Destroys all opponent Warrior cards played on the field." }, { id: 654, name: "Salamandra", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "32268901", starchips: 800, description: "Increases the strength of those who control the power of Salamandra." }, { id: 655, name: "Cursebreaker", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "69666645", starchips: 10, description: "Cancels the magic over all level-reduced monsters and sets them at level 0." }, { id: 656, name: "Eternal Rest", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "95051344", starchips: 999999, description: "Eliminates all Zombie creatures." }, { id: 657, name: "Megamorph", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "22046459", starchips: 5e4, description: "A card that increases the power of any selected monster by 2 levels." }, { id: 658, name: "Metalmorph", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "68540058", starchips: 999999, description: "A card that changes any selected monster to a Machine monster." }, { id: 659, name: "Winged Trumpeter", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "94939166", starchips: 800, description: "A horn that increases the power of Fairy creatures." }, { id: 660, name: "Stain Storm", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "21323861", starchips: 999999, description: "Acid rain destroys an opponent's Machine monsters." }, { id: 661, name: "Crush Card", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "57728570", starchips: 999999, description: "Opponent monsters in play with attack factors of 1500 or more are eliminated." }, { id: 662, name: "Eradicating Aerosol", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "94716515", starchips: 999999, description: "An insecticide for wiping out an opponent's Insect monsters that are currently in play." }, { id: 663, name: "Breath of Light", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "20101223", starchips: 999999, description: "A magic wind that reduces to rubble an opponent's Rock monsters that are currently in play." }, { id: 664, name: "Eternal Draught", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "56606928", starchips: 999999, description: "A blast of heat dries up and eliminates an opponent's Fish monsters that are currently in play." }, { id: 665, name: "Curse of Millennium Shield", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "83094937", starchips: 10, description: "Sacrifices the monster with the highest defense rating and summons Shield." }, { id: 666, name: "Yamadron Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "29089635", starchips: 10, description: "Sacrifices Beast-Warrior, Dragon, and Pyro monsters to summon Yamadron." }, { id: 667, name: "Gate Guardian Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "56483330", starchips: 999999, description: "Sacrifices Kazejin, Suijin, and Sanga of the Thunder to summon Gate Guardian." }, { id: 668, name: "Bright Castle", kind: "equip", type: "Equip", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "82878489", starchips: 800, description: "A glaring light that increases the power of all monsters." }, { id: 669, name: "Shadow Spell", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "29267084", starchips: 999999, description: "Decreases an opponent's in-play monsters by two levels." }, { id: 670, name: "Black Luster Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "55761792", starchips: 100, description: "Ceremony conducted to summon Black Luster Soldier. Sacrifice required." }, { id: 671, name: "Zera Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "81756897", starchips: 100, description: "Ceremony conducted to summon Zera. Sacrifice required." }, { id: 672, name: "Harpie's Feather Duster", kind: "magic", type: "Magic", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "18144506", starchips: 999999, description: "Destroys all opponent Magic cards that are in play." }, { id: 673, name: "War-lion Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "54539105", starchips: 100, description: "Ceremony conducted to summon War Lion. Sacrifice required." }, { id: 674, name: "Beastry Mirror Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "81933259", starchips: 100, description: "Ceremony conducted to summon Fiend's Mirror. Sacrifice required." }, { id: 675, name: "Ultimate Dragon", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "17928958", starchips: 999999, description: "Sacrifice three Blue-eyes to summon Ultimate Dragon." }, { id: 676, name: "Commencement Dance", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "43417563", starchips: 50, description: "Sacrifice Dancer and Warrior to summon Performance of Sword." }, { id: 677, name: "Hamburger Recipe", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "80811661", starchips: 50, description: "A card with the ingredients for making a delicious hamburger." }, { id: 678, name: "Revival of Sennen Genjin", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "16206366", starchips: 100, description: "Sacrifice Beast-Warrior and Golem to summon Sengenjin." }, { id: 679, name: "Novox's Prayer", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "43694075", starchips: 50, description: "Sacrifice Warrior and Scythe Wielder to summon Skull Guardian." }, { id: 680, name: "Curse of Tri-Horned Dragon", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "79699070", starchips: 50, description: "Sacrifice a horned monster to summon Tri-Horned Dragon." }, { id: 681, name: "House of Adhesive Tape", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "15083728", starchips: 999999, description: "Monsters with Attack Factors of 500 or lower are eliminated from the play field." }, { id: 682, name: "Eatgaboon", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "42578427", starchips: 999999, description: "Monsters with Attack Factors of 1000 or lower are eliminated from the play field." }, { id: 683, name: "Bear Trap", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "78977532", starchips: 999999, description: "When an opposing monster's Attack Factor is 1500 or lower, it is eliminated from the play field." }, { id: 684, name: "Invisible Wire", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "15361130", starchips: 999999, description: "When an opposing monster's Attack Factor is 2000 or lower, it is eliminated from the play field." }, { id: 685, name: "Acid Trap Hole", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "41356845", starchips: 999999, description: "When an opposing monster's Attack Factor is 3000 or lower, it is eliminated from the play field." }, { id: 686, name: "Widespread Ruin", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "77754944", starchips: 999999, description: "When an opponent's monster attacks, it is blown to smithereens and eliminated from the play field." }, { id: 687, name: "Goblin Fan", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "4149689", starchips: 999999, description: "Reflects the damage of direct attack cards like Fire Sparks and Inferno back to your opponent." }, { id: 688, name: "Bad Reaction to Simochi", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "40633297", starchips: 999999, description: "A card that reverses the effects of recovery cards and transforms the points to damage." }, { id: 689, name: "Reverse Trap", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "77622396", starchips: 999999, description: "A card that reverses the effects of power-up cards and transforms the effects to power reduction." }, { id: 690, name: "Fake Trap", kind: "trap", type: "Trap", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "3027001", starchips: 999999, description: "A trap card for tricking your opponent. Nothing happens when it is attacked." }, { id: 691, name: "Revived of Serpent Night Dragon", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "39411600", starchips: 50, description: "Select a specific monster for sacrifice and summon Serpent Night Dragon." }, { id: 692, name: "Turtle Oath", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "76806714", starchips: 100, description: "Sacrifice crab and turtle to summon Crab Turtle." }, { id: 693, name: "Contruct of Mask", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "2304453", starchips: 100, description: "Sacrifice a masked one to summon a new mask." }, { id: 694, name: "Resurrection of Chakra", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "39399168", starchips: 100, description: "Sacrifice 3 Fiend monsters to conduct the ritual for the Resurrection of Chakra." }, { id: 695, name: "Puppet Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "5783166", starchips: 50, description: "Sacrifice Puppeteer and Machine monsters to summon the Puppet." }, { id: 696, name: "Javelin Beetle Pact", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "41182875", starchips: 999999, description: "Sacrifice the stag beetle and beetle to summon Javelin Beetle." }, { id: 697, name: "Garma Sword Oath", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "78577570", starchips: 50, description: "Sacrifice the Ashura's Arm and Sword-wielder to summon." }, { id: 698, name: "Cosmo Queen's Prayer", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "4561679", starchips: 50, description: "Sacrifice a normal Queen to summon Cosmo Queen." }, { id: 699, name: "Revival of Skeleton Rider", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "31066283", starchips: 10, description: "Sacrifice Temple and Cockroach to summon Dokurorider." }, { id: 700, name: "Fortress Whale's Oath", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: "77454922", starchips: 10, description: "Sacrifice Horn and Machine Fish to summon Sea Fortress." }, { id: 701, name: "Performance of Sword", kind: "monster", type: "Warrior", attribute: "Earth", level: 6, atk: 1950, def: 1850, stars: ["Sun", "Saturn"], password: null, starchips: null, description: "A warrior dancer with fancy dance steps." }, { id: 702, name: "Hungry Burger", kind: "monster", type: "Warrior", attribute: "Dark", level: 6, atk: 2e3, def: 1850, stars: ["Moon", "Mars"], password: null, starchips: null, description: "Attracts hungry enemies with tasty aromas and eats them when they get close enough." }, { id: 703, name: "Sengenjin", kind: "monster", type: "Beast-Warrior", attribute: "Earth", level: 8, atk: 2750, def: 2500, stars: ["Jupiter", "Mercury"], password: null, starchips: null, description: "A headstrong, primitive man equipped with a Millennium Item." }, { id: 704, name: "Skull Guardian", kind: "monster", type: "Warrior", attribute: "Light", level: 7, atk: 2050, def: 2500, stars: ["Sun", "Jupiter"], password: null, starchips: null, description: "A guardian of the law that doesn't forgive cheating. Attacks enemies with its sword-like arms." }, { id: 705, name: "Tri-horned Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 8, atk: 2850, def: 2350, stars: ["Moon", "Jupiter"], password: null, starchips: null, description: "A wicked dragon with three horns protruding from its head." }, { id: 706, name: "Serpent Night Dragon", kind: "monster", type: "Dragon", attribute: "Dark", level: 7, atk: 2350, def: 2400, stars: ["Mercury", "Pluto"], password: null, starchips: null, description: "A dragon created from the soul of a wicked knight." }, { id: 707, name: "Skull Knight", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 7, atk: 2650, def: 2250, stars: ["Mercury", "Neptune"], password: "2504891", starchips: 999999, description: "A monk who has conducted several rituals in the netherworld, and who is capable of using both weapons and magic." }, { id: 708, name: "Cosmo Queen", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 8, atk: 2900, def: 2450, stars: ["Venus", "Uranus"], password: null, starchips: null, description: "A queen who rules over all the stars in the universe." }, { id: 709, name: "Chakra", kind: "monster", type: "Fiend", attribute: "Dark", level: 7, atk: 2450, def: 2e3, stars: ["Mercury", "Moon"], password: null, starchips: null, description: "A twisting shape that attacks with tentacle-like arms." }, { id: 710, name: "Crab Turtle", kind: "monster", type: "Aqua", attribute: "Water", level: 8, atk: 2550, def: 2500, stars: ["Neptune", "Jupiter"], password: null, starchips: null, description: "A creature with a turtle shell and crab scissors to provide high attack and defense factors." }, { id: 711, name: "Mikazukinoyaiba", kind: "monster", type: "Dragon", attribute: "Dark", level: 7, atk: 2200, def: 2350, stars: ["Sun", "Uranus"], password: "38277918", starchips: 999999, description: "A dragon warrior armed with a crescent-shaped sword. Rumored to be from the moon." }, { id: 712, name: "Meteor Dragon", kind: "monster", type: "Dragon", attribute: "Earth", level: 6, atk: 1800, def: 2e3, stars: ["Uranus", "Neptune"], password: "64271667", starchips: 999999, description: "A dragon that arrived on earth by means of a comet that fell from the far reaches of space." }, { id: 713, name: "Meteor B. Dragon", kind: "monster", type: "Dragon", attribute: "Fire", level: 8, atk: 3500, def: 2e3, stars: ["Mars", "Sun"], password: null, starchips: null, description: "With the burning hide of a meteorite, this creature vaporizes all that it touches." }, { id: 714, name: "Firewing Pegasus", kind: "monster", type: "Beast", attribute: "Fire", level: 6, atk: 2250, def: 1800, stars: ["Mars", "Moon"], password: "27054370", starchips: 999999, description: "A heavenly stallion that flies across the skies on scarlet wings." }, { id: 715, name: "Psycho-Puppet", kind: "monster", type: "Fiend", attribute: "Dark", level: 7, atk: 2e3, def: 2350, stars: ["Moon", "Saturn"], password: null, starchips: null, description: "A mysterious doll with a strange dance that robs the power of opposing monsters." }, { id: 716, name: "Garma Sword", kind: "monster", type: "Warrior", attribute: "Dark", level: 7, atk: 2550, def: 2150, stars: ["Moon", "Uranus"], password: null, starchips: null, description: "A skilled warrior that wields six swords against opposing monsters." }, { id: 717, name: "Javelin Beetle", kind: "monster", type: "Insect", attribute: "Earth", level: 8, atk: 2450, def: 2550, stars: ["Jupiter", "Uranus"], password: null, starchips: null, description: "A creature with lethal scissors that cut through almost anything." }, { id: 718, name: "Fortress Whale", kind: "monster", type: "Fish", attribute: "Water", level: 7, atk: 2350, def: 2150, stars: ["Neptune", "Saturn"], password: null, starchips: null, description: "A sea monster with a cannon mounted on its back to blow its enemies out of the water." }, { id: 719, name: "Dokurorider", kind: "monster", type: "Zombie", attribute: "Dark", level: 6, atk: 1900, def: 1850, stars: ["Uranus", "Mars"], password: null, starchips: null, description: "A lonely rider that races across the wasteland, raising thick clouds of dust." }, { id: 720, name: "Mask of Shine & Dark", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 6, atk: 2e3, def: 1800, stars: ["Venus", "Pluto"], password: null, starchips: null, description: "A creature that twists the fabric of light and darkness to generate images to confuse opponents." }, { id: 721, name: "Dark Magic Ritual", kind: "ritual", type: "Ritual", attribute: null, level: 0, atk: 0, def: 0, stars: null, password: null, starchips: null, description: "Ceremony for summoning the Magician of Black Chaos. Sacrifice required." }, { id: 722, name: "Magician of Black Chaos", kind: "monster", type: "Spellcaster", attribute: "Dark", level: 8, atk: 2800, def: 2600, stars: ["Mercury", "Mars"], password: null, starchips: null, description: "The ultimate magic-user, who wields the power of chaos borne from the fusion of Dark and Light." }];

// src/data/fusions.json
var fusions_default = [[2, 8, 638], [2, 9, 470], [2, 10, 551], [2, 12, 551], [2, 17, 551], [2, 18, 551], [2, 19, 551], [2, 20, 551], [2, 21, 551], [2, 24, 470], [2, 28, 531], [2, 30, 470], [2, 34, 551], [2, 45, 462], [2, 46, 627], [2, 47, 627], [2, 61, 627], [2, 65, 627], [2, 74, 531], [2, 75, 638], [2, 83, 551], [2, 89, 449], [2, 91, 627], [2, 100, 41], [2, 102, 551], [2, 103, 551], [2, 104, 551], [2, 107, 41], [2, 108, 470], [2, 109, 582], [2, 110, 41], [2, 111, 551], [2, 112, 551], [2, 113, 627], [2, 115, 551], [2, 118, 41], [2, 120, 41], [2, 121, 627], [2, 123, 638], [2, 127, 551], [2, 129, 551], [2, 130, 582], [2, 132, 470], [2, 134, 582], [2, 135, 470], [2, 136, 551], [2, 138, 41], [2, 139, 470], [2, 146, 551], [2, 147, 41], [2, 148, 551], [2, 149, 551], [2, 151, 41], [2, 153, 470], [2, 154, 470], [2, 156, 41], [2, 157, 638], [2, 158, 638], [2, 160, 41], [2, 161, 41], [2, 164, 551], [2, 166, 41], [2, 167, 531], [2, 169, 551], [2, 170, 582], [2, 172, 41], [2, 173, 551], [2, 175, 551], [2, 177, 449], [2, 178, 551], [2, 179, 551], [2, 180, 638], [2, 182, 551], [2, 185, 41], [2, 188, 627], [2, 189, 627], [2, 190, 551], [2, 191, 462], [2, 192, 582], [2, 193, 449], [2, 195, 41], [2, 197, 470], [2, 198, 582], [2, 201, 627], [2, 202, 627], [2, 203, 470], [2, 208, 582], [2, 211, 462], [2, 214, 41], [2, 215, 470], [2, 220, 551], [2, 224, 551], [2, 226, 41], [2, 228, 470], [2, 229, 582], [2, 231, 551], [2, 233, 551], [2, 234, 551], [2, 235, 41], [2, 236, 551], [2, 237, 531], [2, 238, 638], [2, 239, 551], [2, 241, 470], [2, 244, 531], [2, 247, 431], [2, 248, 627], [2, 250, 41], [2, 251, 626], [2, 253, 551], [2, 255, 627], [2, 256, 41], [2, 257, 531], [2, 259, 551], [2, 260, 582], [2, 262, 41], [2, 263, 531], [2, 264, 582], [2, 266, 41], [2, 267, 551], [2, 268, 551], [2, 269, 551], [2, 271, 551], [2, 273, 638], [2, 274, 638], [2, 276, 582], [2, 279, 551], [2, 280, 41], [2, 281, 551], [2, 282, 627], [2, 286, 551], [2, 288, 551], [2, 290, 41], [2, 293, 41], [2, 294, 41], [2, 299, 41], [2, 354, 41], [2, 359, 470], [2, 362, 41], [2, 366, 531], [2, 379, 551], [2, 387, 551], [2, 388, 551], [2, 395, 582], [2, 396, 582], [2, 399, 41], [2, 403, 627], [2, 425, 458], [2, 426, 531], [2, 429, 582], [2, 436, 431], [2, 448, 458], [2, 453, 531], [2, 454, 531], [2, 455, 531], [2, 456, 531], [2, 457, 531], [2, 459, 462], [2, 460, 462], [2, 461, 462], [2, 462, 458], [2, 463, 462], [2, 469, 41], [2, 481, 627], [2, 487, 627], [2, 488, 638], [2, 489, 638], [2, 492, 582], [2, 502, 41], [2, 503, 449], [2, 505, 531], [2, 510, 638], [2, 511, 638], [2, 515, 531], [2, 516, 531], [2, 517, 531], [2, 527, 627], [2, 528, 627], [2, 530, 551], [2, 537, 462], [2, 539, 470], [2, 540, 582], [2, 546, 626], [2, 547, 638], [2, 548, 470], [2, 553, 41], [2, 554, 551], [2, 556, 470], [2, 558, 531], [2, 559, 41], [2, 563, 551], [2, 567, 638], [2, 574, 551], [2, 575, 627], [2, 578, 551], [2, 579, 638], [2, 584, 582], [2, 586, 41], [2, 588, 638], [2, 589, 638], [2, 591, 531], [2, 592, 582], [2, 597, 627], [2, 598, 627], [2, 600, 551], [2, 601, 582], [2, 604, 627], [2, 608, 582], [2, 610, 462], [2, 616, 582], [2, 618, 551], [2, 620, 638], [2, 621, 551], [2, 623, 531], [2, 628, 551], [2, 629, 627], [2, 632, 531], [2, 633, 582], [2, 635, 41], [2, 637, 638], [2, 641, 41], [2, 642, 627], [2, 649, 551], [3, 4, 31], [3, 7, 31], [3, 122, 31], [3, 138, 31], [3, 200, 31], [3, 280, 641], [3, 296, 31], [3, 298, 31], [3, 561, 31], [3, 603, 31], [4, 6, 31], [4, 8, 571], [4, 9, 97], [4, 16, 69], [4, 17, 10], [4, 18, 10], [4, 19, 10], [4, 20, 10], [4, 21, 10], [4, 24, 97], [4, 25, 31], [4, 28, 426], [4, 30, 97], [4, 34, 10], [4, 36, 97], [4, 41, 11], [4, 43, 11], [4, 45, 425], [4, 48, 31], [4, 58, 31], [4, 59, 31], [4, 62, 386], [4, 66, 11], [4, 70, 448], [4, 71, 448], [4, 74, 426], [4, 75, 571], [4, 78, 11], [4, 83, 10], [4, 84, 31], [4, 88, 31], [4, 89, 448], [4, 93, 11], [4, 96, 97], [4, 97, 545], [4, 98, 97], [4, 99, 39], [4, 100, 502], [4, 102, 10], [4, 103, 10], [4, 104, 10], [4, 107, 502], [4, 108, 97], [4, 110, 502], [4, 112, 10], [4, 115, 10], [4, 118, 502], [4, 119, 31], [4, 120, 502], [4, 123, 571], [4, 124, 409], [4, 127, 11], [4, 129, 10], [4, 131, 73], [4, 132, 97], [4, 135, 97], [4, 136, 10], [4, 137, 31], [4, 138, 502], [4, 139, 97], [4, 140, 448], [4, 141, 31], [4, 146, 97], [4, 147, 502], [4, 148, 10], [4, 149, 10], [4, 150, 73], [4, 151, 502], [4, 152, 448], [4, 153, 97], [4, 154, 97], [4, 156, 502], [4, 157, 571], [4, 158, 571], [4, 160, 502], [4, 161, 502], [4, 162, 31], [4, 164, 10], [4, 165, 11], [4, 166, 502], [4, 167, 426], [4, 169, 10], [4, 172, 502], [4, 173, 10], [4, 175, 10], [4, 177, 448], [4, 178, 10], [4, 179, 10], [4, 180, 571], [4, 182, 502], [4, 185, 502], [4, 187, 31], [4, 190, 10], [4, 191, 425], [4, 193, 448], [4, 194, 31], [4, 195, 502], [4, 196, 448], [4, 197, 97], [4, 199, 448], [4, 202, 31], [4, 203, 97], [4, 205, 448], [4, 206, 448], [4, 211, 425], [4, 212, 31], [4, 214, 502], [4, 215, 97], [4, 218, 31], [4, 219, 31], [4, 220, 10], [4, 222, 31], [4, 224, 502], [4, 225, 11], [4, 226, 502], [4, 227, 448], [4, 228, 97], [4, 231, 502], [4, 232, 31], [4, 233, 10], [4, 234, 11], [4, 235, 502], [4, 236, 502], [4, 237, 426], [4, 238, 571], [4, 239, 502], [4, 240, 31], [4, 241, 97], [4, 243, 448], [4, 244, 426], [4, 245, 31], [4, 246, 31], [4, 249, 448], [4, 250, 502], [4, 253, 10], [4, 254, 31], [4, 256, 502], [4, 257, 426], [4, 258, 448], [4, 259, 10], [4, 262, 502], [4, 263, 426], [4, 265, 448], [4, 266, 502], [4, 267, 502], [4, 268, 10], [4, 269, 10], [4, 270, 448], [4, 271, 10], [4, 273, 571], [4, 274, 571], [4, 275, 409], [4, 277, 31], [4, 279, 10], [4, 280, 502], [4, 283, 409], [4, 286, 409], [4, 287, 31], [4, 288, 10], [4, 289, 448], [4, 290, 502], [4, 292, 448], [4, 293, 502], [4, 294, 502], [4, 297, 409], [4, 298, 31], [4, 299, 502], [4, 351, 97], [4, 352, 11], [4, 354, 502], [4, 355, 409], [4, 359, 97], [4, 361, 448], [4, 362, 502], [4, 366, 426], [4, 368, 545], [4, 369, 11], [4, 371, 613], [4, 384, 31], [4, 387, 10], [4, 388, 409], [4, 393, 448], [4, 394, 409], [4, 398, 448], [4, 399, 502], [4, 402, 31], [4, 405, 409], [4, 406, 409], [4, 408, 409], [4, 410, 409], [4, 411, 409], [4, 412, 409], [4, 413, 409], [4, 414, 409], [4, 416, 409], [4, 417, 409], [4, 418, 409], [4, 419, 409], [4, 420, 409], [4, 421, 409], [4, 422, 409], [4, 423, 409], [4, 425, 613], [4, 430, 448], [4, 431, 448], [4, 432, 448], [4, 435, 448], [4, 438, 409], [4, 441, 409], [4, 444, 448], [4, 445, 448], [4, 446, 448], [4, 449, 448], [4, 450, 448], [4, 451, 448], [4, 452, 448], [4, 454, 426], [4, 455, 426], [4, 456, 426], [4, 457, 426], [4, 458, 613], [4, 459, 425], [4, 460, 425], [4, 461, 425], [4, 462, 425], [4, 463, 425], [4, 469, 502], [4, 470, 97], [4, 474, 448], [4, 484, 448], [4, 488, 571], [4, 489, 571], [4, 490, 31], [4, 497, 448], [4, 502, 11], [4, 503, 448], [4, 505, 426], [4, 508, 409], [4, 510, 571], [4, 511, 571], [4, 512, 409], [4, 513, 409], [4, 514, 409], [4, 515, 426], [4, 516, 426], [4, 517, 426], [4, 518, 448], [4, 519, 73], [4, 520, 443], [4, 524, 448], [4, 530, 10], [4, 534, 31], [4, 537, 425], [4, 539, 97], [4, 544, 409], [4, 545, 39], [4, 547, 571], [4, 548, 97], [4, 549, 448], [4, 550, 448], [4, 553, 502], [4, 554, 11], [4, 556, 97], [4, 557, 409], [4, 558, 426], [4, 559, 502], [4, 561, 31], [4, 563, 10], [4, 567, 571], [4, 574, 10], [4, 578, 10], [4, 579, 571], [4, 580, 409], [4, 583, 448], [4, 585, 409], [4, 586, 502], [4, 588, 571], [4, 589, 571], [4, 591, 426], [4, 593, 448], [4, 594, 571], [4, 596, 545], [4, 599, 448], [4, 600, 10], [4, 602, 448], [4, 604, 31], [4, 605, 448], [4, 606, 448], [4, 610, 425], [4, 611, 31], [4, 615, 448], [4, 620, 571], [4, 621, 11], [4, 623, 426], [4, 624, 73], [4, 625, 73], [4, 628, 10], [4, 632, 426], [4, 634, 448], [4, 635, 502], [4, 637, 571], [4, 638, 571], [4, 641, 11], [4, 643, 409], [4, 646, 448], [4, 647, 448], [4, 648, 409], [4, 649, 11], [4, 658, 409], [4, 719, 39], [5, 13, 650], [5, 17, 377], [5, 18, 377], [5, 19, 377], [5, 20, 377], [5, 21, 377], [5, 34, 377], [5, 62, 650], [5, 103, 22], [5, 104, 377], [5, 115, 377], [5, 117, 650], [5, 125, 650], [5, 129, 377], [5, 179, 377], [5, 180, 594], [5, 186, 650], [5, 190, 377], [5, 207, 650], [5, 220, 377], [5, 253, 377], [5, 259, 377], [5, 268, 377], [5, 272, 650], [5, 280, 641], [5, 282, 642], [5, 292, 450], [5, 300, 650], [5, 387, 377], [5, 466, 650], [5, 468, 650], [5, 504, 567], [5, 530, 377], [5, 538, 650], [5, 552, 650], [5, 574, 377], [5, 578, 377], [5, 581, 650], [5, 595, 650], [5, 628, 377], [5, 636, 650], [6, 7, 31], [6, 103, 22], [6, 122, 31], [6, 138, 31], [6, 180, 594], [6, 200, 31], [6, 280, 641], [6, 296, 31], [6, 298, 31], [6, 561, 31], [6, 603, 31], [7, 8, 571], [7, 9, 97], [7, 16, 69], [7, 17, 10], [7, 18, 10], [7, 19, 10], [7, 20, 10], [7, 21, 10], [7, 24, 97], [7, 25, 31], [7, 28, 426], [7, 30, 97], [7, 34, 10], [7, 36, 97], [7, 41, 11], [7, 43, 11], [7, 45, 425], [7, 48, 31], [7, 58, 31], [7, 59, 31], [7, 62, 386], [7, 66, 11], [7, 70, 448], [7, 71, 448], [7, 74, 426], [7, 75, 571], [7, 78, 11], [7, 83, 10], [7, 84, 31], [7, 88, 31], [7, 89, 448], [7, 93, 11], [7, 96, 97], [7, 97, 545], [7, 98, 97], [7, 99, 39], [7, 100, 11], [7, 102, 10], [7, 103, 10], [7, 104, 10], [7, 107, 11], [7, 108, 97], [7, 110, 11], [7, 112, 10], [7, 115, 10], [7, 118, 11], [7, 119, 31], [7, 120, 11], [7, 123, 571], [7, 124, 409], [7, 127, 11], [7, 129, 10], [7, 131, 73], [7, 132, 97], [7, 135, 97], [7, 136, 10], [7, 137, 31], [7, 138, 11], [7, 139, 97], [7, 140, 448], [7, 141, 31], [7, 146, 97], [7, 147, 11], [7, 148, 10], [7, 149, 10], [7, 150, 73], [7, 151, 11], [7, 152, 448], [7, 153, 97], [7, 154, 97], [7, 156, 11], [7, 157, 571], [7, 158, 571], [7, 160, 11], [7, 161, 11], [7, 162, 31], [7, 164, 10], [7, 165, 11], [7, 166, 11], [7, 167, 426], [7, 169, 10], [7, 172, 11], [7, 173, 10], [7, 175, 10], [7, 177, 448], [7, 178, 10], [7, 179, 10], [7, 180, 571], [7, 182, 11], [7, 185, 11], [7, 187, 31], [7, 190, 10], [7, 191, 425], [7, 193, 448], [7, 194, 31], [7, 195, 11], [7, 196, 448], [7, 197, 97], [7, 199, 448], [7, 202, 31], [7, 203, 97], [7, 205, 448], [7, 206, 448], [7, 211, 425], [7, 212, 31], [7, 214, 11], [7, 215, 97], [7, 218, 31], [7, 219, 31], [7, 220, 10], [7, 222, 31], [7, 224, 11], [7, 225, 11], [7, 226, 11], [7, 227, 448], [7, 228, 97], [7, 231, 11], [7, 232, 31], [7, 233, 10], [7, 234, 11], [7, 235, 11], [7, 236, 11], [7, 237, 426], [7, 238, 571], [7, 239, 11], [7, 240, 31], [7, 241, 97], [7, 243, 448], [7, 244, 426], [7, 245, 31], [7, 246, 31], [7, 249, 448], [7, 250, 11], [7, 253, 10], [7, 254, 31], [7, 256, 11], [7, 257, 426], [7, 258, 448], [7, 259, 10], [7, 262, 11], [7, 263, 426], [7, 265, 448], [7, 266, 11], [7, 267, 11], [7, 268, 10], [7, 269, 10], [7, 270, 448], [7, 271, 10], [7, 273, 571], [7, 274, 571], [7, 275, 409], [7, 277, 31], [7, 279, 10], [7, 280, 11], [7, 283, 409], [7, 286, 409], [7, 287, 31], [7, 288, 10], [7, 289, 448], [7, 290, 11], [7, 292, 448], [7, 293, 11], [7, 294, 11], [7, 297, 409], [7, 298, 31], [7, 299, 11], [7, 351, 97], [7, 352, 11], [7, 354, 11], [7, 355, 409], [7, 359, 97], [7, 361, 448], [7, 362, 11], [7, 366, 426], [7, 368, 545], [7, 369, 11], [7, 371, 613], [7, 384, 31], [7, 387, 10], [7, 388, 409], [7, 393, 448], [7, 394, 409], [7, 398, 448], [7, 399, 11], [7, 402, 31], [7, 405, 409], [7, 406, 409], [7, 408, 409], [7, 410, 409], [7, 411, 409], [7, 412, 409], [7, 413, 409], [7, 414, 409], [7, 416, 409], [7, 417, 409], [7, 418, 409], [7, 419, 409], [7, 420, 409], [7, 421, 409], [7, 422, 409], [7, 423, 409], [7, 425, 613], [7, 430, 448], [7, 431, 448], [7, 432, 448], [7, 435, 448], [7, 438, 409], [7, 441, 409], [7, 444, 448], [7, 445, 448], [7, 446, 448], [7, 449, 448], [7, 450, 448], [7, 451, 448], [7, 452, 448], [7, 454, 426], [7, 455, 426], [7, 456, 426], [7, 457, 426], [7, 458, 613], [7, 459, 425], [7, 460, 425], [7, 461, 425], [7, 462, 425], [7, 463, 425], [7, 469, 11], [7, 470, 97], [7, 474, 448], [7, 484, 448], [7, 488, 571], [7, 489, 571], [7, 490, 31], [7, 497, 448], [7, 502, 11], [7, 503, 448], [7, 505, 426], [7, 508, 409], [7, 510, 571], [7, 511, 571], [7, 512, 409], [7, 513, 409], [7, 514, 409], [7, 515, 426], [7, 516, 426], [7, 517, 426], [7, 518, 448], [7, 519, 73], [7, 520, 443], [7, 524, 448], [7, 530, 10], [7, 534, 31], [7, 537, 425], [7, 539, 97], [7, 544, 409], [7, 545, 39], [7, 547, 571], [7, 548, 97], [7, 549, 448], [7, 550, 448], [7, 553, 11], [7, 554, 11], [7, 556, 97], [7, 557, 409], [7, 558, 426], [7, 559, 11], [7, 561, 31], [7, 563, 10], [7, 567, 571], [7, 574, 10], [7, 578, 10], [7, 579, 571], [7, 580, 409], [7, 583, 448], [7, 585, 409], [7, 586, 11], [7, 588, 571], [7, 589, 571], [7, 591, 426], [7, 593, 448], [7, 594, 571], [7, 596, 545], [7, 599, 448], [7, 600, 10], [7, 602, 448], [7, 604, 31], [7, 605, 448], [7, 606, 448], [7, 610, 425], [7, 611, 31], [7, 615, 448], [7, 620, 571], [7, 621, 11], [7, 623, 426], [7, 624, 73], [7, 625, 73], [7, 628, 10], [7, 632, 426], [7, 634, 448], [7, 635, 11], [7, 637, 571], [7, 638, 571], [7, 641, 11], [7, 643, 409], [7, 646, 448], [7, 647, 448], [7, 648, 409], [7, 649, 11], [7, 719, 39], [8, 9, 228], [8, 10, 571], [8, 11, 571], [8, 24, 228], [8, 30, 99], [8, 31, 571], [8, 36, 99], [8, 39, 571], [8, 46, 487], [8, 47, 487], [8, 61, 487], [8, 62, 638], [8, 65, 487], [8, 73, 571], [8, 81, 571], [8, 91, 487], [8, 94, 571], [8, 96, 99], [8, 97, 99], [8, 98, 99], [8, 100, 511], [8, 107, 511], [8, 108, 228], [8, 109, 638], [8, 110, 511], [8, 113, 487], [8, 118, 511], [8, 120, 511], [8, 121, 487], [8, 122, 571], [8, 128, 638], [8, 129, 638], [8, 132, 99], [8, 135, 228], [8, 138, 511], [8, 139, 228], [8, 146, 228], [8, 147, 511], [8, 151, 511], [8, 153, 228], [8, 154, 228], [8, 156, 511], [8, 160, 511], [8, 161, 511], [8, 166, 511], [8, 168, 571], [8, 172, 511], [8, 180, 638], [8, 182, 511], [8, 185, 511], [8, 188, 487], [8, 189, 487], [8, 192, 638], [8, 195, 511], [8, 197, 228], [8, 200, 571], [8, 201, 487], [8, 202, 487], [8, 203, 228], [8, 214, 511], [8, 215, 99], [8, 216, 638], [8, 224, 511], [8, 226, 511], [8, 228, 99], [8, 231, 511], [8, 234, 638], [8, 235, 511], [8, 236, 511], [8, 239, 638], [8, 241, 99], [8, 243, 638], [8, 248, 487], [8, 249, 638], [8, 250, 511], [8, 251, 638], [8, 252, 638], [8, 253, 638], [8, 255, 487], [8, 256, 511], [8, 260, 638], [8, 262, 511], [8, 266, 638], [8, 267, 511], [8, 280, 638], [8, 282, 487], [8, 285, 620], [8, 290, 511], [8, 293, 511], [8, 294, 511], [8, 296, 571], [8, 298, 571], [8, 299, 638], [8, 351, 99], [8, 352, 638], [8, 353, 571], [8, 354, 511], [8, 357, 571], [8, 359, 99], [8, 362, 511], [8, 363, 638], [8, 368, 99], [8, 381, 620], [8, 383, 571], [8, 386, 571], [8, 395, 638], [8, 399, 511], [8, 403, 487], [8, 409, 571], [8, 424, 571], [8, 425, 571], [8, 426, 571], [8, 428, 638], [8, 429, 638], [8, 430, 638], [8, 431, 638], [8, 432, 638], [8, 433, 638], [8, 434, 638], [8, 435, 638], [8, 443, 571], [8, 448, 571], [8, 469, 511], [8, 470, 99], [8, 475, 620], [8, 481, 487], [8, 494, 638], [8, 502, 511], [8, 527, 487], [8, 528, 487], [8, 530, 638], [8, 536, 620], [8, 539, 99], [8, 545, 99], [8, 548, 228], [8, 553, 511], [8, 555, 571], [8, 556, 228], [8, 559, 511], [8, 561, 571], [8, 569, 620], [8, 574, 638], [8, 586, 511], [8, 590, 620], [8, 592, 638], [8, 596, 99], [8, 597, 487], [8, 598, 487], [8, 600, 638], [8, 603, 571], [8, 604, 487], [8, 612, 638], [8, 621, 638], [8, 622, 638], [8, 625, 638], [8, 626, 638], [8, 628, 638], [8, 629, 487], [8, 631, 638], [8, 635, 638], [8, 641, 638], [8, 642, 487], [8, 649, 638], [8, 712, 571], [9, 10, 97], [9, 11, 39], [9, 16, 470], [9, 17, 470], [9, 18, 470], [9, 19, 470], [9, 20, 470], [9, 21, 470], [9, 28, 457], [9, 31, 97], [9, 34, 470], [9, 40, 154], [9, 41, 96], [9, 42, 470], [9, 59, 564], [9, 73, 39], [9, 75, 228], [9, 81, 545], [9, 94, 545], [9, 97, 545], [9, 100, 30], [9, 101, 215], [9, 104, 470], [9, 107, 30], [9, 108, 36], [9, 110, 30], [9, 114, 470], [9, 118, 30], [9, 120, 96], [9, 122, 97], [9, 123, 228], [9, 128, 470], [9, 129, 470], [9, 138, 97], [9, 142, 470], [9, 143, 470], [9, 144, 470], [9, 145, 470], [9, 147, 30], [9, 151, 96], [9, 154, 215], [9, 156, 30], [9, 157, 228], [9, 158, 228], [9, 160, 30], [9, 161, 30], [9, 165, 96], [9, 166, 30], [9, 167, 457], [9, 168, 97], [9, 172, 30], [9, 174, 470], [9, 176, 215], [9, 179, 470], [9, 180, 228], [9, 182, 30], [9, 183, 470], [9, 184, 470], [9, 185, 30], [9, 190, 470], [9, 192, 100], [9, 195, 30], [9, 200, 97], [9, 210, 154], [9, 213, 470], [9, 214, 30], [9, 216, 470], [9, 220, 470], [9, 224, 30], [9, 225, 96], [9, 226, 30], [9, 231, 30], [9, 235, 30], [9, 236, 30], [9, 237, 457], [9, 238, 228], [9, 239, 30], [9, 242, 154], [9, 244, 457], [9, 247, 539], [9, 250, 30], [9, 253, 470], [9, 256, 96], [9, 257, 457], [9, 259, 470], [9, 262, 30], [9, 263, 457], [9, 266, 30], [9, 267, 30], [9, 268, 470], [9, 273, 228], [9, 274, 228], [9, 280, 30], [9, 282, 642], [9, 284, 470], [9, 290, 30], [9, 293, 30], [9, 294, 96], [9, 296, 97], [9, 298, 97], [9, 299, 96], [9, 352, 96], [9, 353, 97], [9, 354, 96], [9, 357, 545], [9, 362, 30], [9, 366, 457], [9, 387, 470], [9, 399, 30], [9, 409, 39], [9, 417, 215], [9, 424, 39], [9, 425, 545], [9, 428, 470], [9, 436, 539], [9, 448, 545], [9, 455, 457], [9, 469, 30], [9, 486, 470], [9, 488, 228], [9, 489, 99], [9, 502, 96], [9, 505, 457], [9, 510, 228], [9, 511, 99], [9, 515, 457], [9, 516, 457], [9, 530, 470], [9, 545, 39], [9, 547, 228], [9, 553, 96], [9, 555, 39], [9, 558, 457], [9, 559, 96], [9, 561, 97], [9, 567, 99], [9, 574, 470], [9, 579, 228], [9, 586, 30], [9, 588, 228], [9, 589, 228], [9, 591, 457], [9, 603, 97], [9, 612, 470], [9, 620, 99], [9, 628, 470], [9, 635, 30], [9, 637, 99], [9, 641, 96], [9, 644, 154], [9, 649, 96], [9, 712, 39], [10, 16, 69], [10, 24, 97], [10, 28, 426], [10, 30, 97], [10, 36, 97], [10, 41, 551], [10, 43, 11], [10, 45, 425], [10, 62, 386], [10, 66, 11], [10, 70, 448], [10, 71, 448], [10, 74, 426], [10, 75, 571], [10, 78, 11], [10, 89, 448], [10, 93, 11], [10, 96, 97], [10, 97, 545], [10, 98, 97], [10, 99, 39], [10, 100, 11], [10, 107, 11], [10, 108, 97], [10, 110, 11], [10, 118, 11], [10, 120, 11], [10, 123, 571], [10, 124, 409], [10, 127, 11], [10, 131, 73], [10, 132, 97], [10, 135, 97], [10, 138, 11], [10, 139, 97], [10, 140, 448], [10, 146, 97], [10, 147, 11], [10, 150, 73], [10, 151, 11], [10, 152, 448], [10, 153, 97], [10, 154, 97], [10, 156, 11], [10, 157, 571], [10, 158, 571], [10, 160, 11], [10, 161, 11], [10, 165, 11], [10, 166, 11], [10, 167, 426], [10, 172, 11], [10, 177, 448], [10, 180, 571], [10, 182, 11], [10, 185, 11], [10, 191, 425], [10, 193, 448], [10, 195, 11], [10, 196, 448], [10, 197, 97], [10, 199, 448], [10, 203, 97], [10, 205, 448], [10, 206, 448], [10, 211, 425], [10, 214, 11], [10, 215, 97], [10, 224, 11], [10, 225, 11], [10, 226, 11], [10, 227, 448], [10, 228, 97], [10, 231, 11], [10, 234, 11], [10, 235, 11], [10, 236, 11], [10, 237, 426], [10, 238, 571], [10, 239, 11], [10, 241, 97], [10, 243, 448], [10, 244, 426], [10, 249, 448], [10, 250, 11], [10, 256, 11], [10, 257, 426], [10, 258, 448], [10, 262, 11], [10, 263, 426], [10, 264, 551], [10, 265, 448], [10, 266, 11], [10, 267, 11], [10, 270, 448], [10, 273, 571], [10, 274, 571], [10, 275, 409], [10, 280, 11], [10, 283, 409], [10, 286, 409], [10, 289, 448], [10, 290, 11], [10, 292, 448], [10, 293, 11], [10, 294, 11], [10, 297, 409], [10, 299, 11], [10, 351, 97], [10, 352, 11], [10, 354, 11], [10, 355, 409], [10, 359, 97], [10, 361, 448], [10, 362, 11], [10, 366, 426], [10, 368, 545], [10, 369, 11], [10, 371, 613], [10, 388, 409], [10, 393, 448], [10, 394, 409], [10, 395, 551], [10, 398, 448], [10, 399, 11], [10, 405, 409], [10, 406, 409], [10, 408, 409], [10, 410, 409], [10, 411, 409], [10, 412, 409], [10, 413, 409], [10, 414, 409], [10, 416, 409], [10, 417, 409], [10, 418, 409], [10, 419, 409], [10, 420, 409], [10, 421, 409], [10, 422, 409], [10, 423, 409], [10, 425, 613], [10, 430, 448], [10, 431, 448], [10, 432, 448], [10, 433, 551], [10, 435, 448], [10, 438, 409], [10, 441, 409], [10, 444, 448], [10, 445, 448], [10, 446, 448], [10, 449, 448], [10, 450, 448], [10, 451, 448], [10, 452, 448], [10, 454, 426], [10, 455, 426], [10, 456, 426], [10, 457, 426], [10, 458, 613], [10, 459, 425], [10, 460, 425], [10, 461, 425], [10, 462, 425], [10, 463, 425], [10, 469, 11], [10, 470, 97], [10, 474, 448], [10, 484, 448], [10, 488, 571], [10, 489, 571], [10, 497, 448], [10, 502, 11], [10, 503, 448], [10, 505, 426], [10, 508, 409], [10, 510, 571], [10, 511, 571], [10, 512, 409], [10, 513, 409], [10, 514, 409], [10, 515, 426], [10, 516, 426], [10, 517, 426], [10, 518, 448], [10, 519, 73], [10, 520, 443], [10, 524, 448], [10, 532, 551], [10, 537, 425], [10, 539, 97], [10, 544, 409], [10, 545, 39], [10, 547, 571], [10, 548, 97], [10, 549, 448], [10, 550, 448], [10, 553, 11], [10, 554, 11], [10, 555, 82], [10, 556, 97], [10, 557, 409], [10, 558, 426], [10, 559, 11], [10, 567, 571], [10, 579, 571], [10, 580, 409], [10, 583, 448], [10, 585, 409], [10, 586, 11], [10, 588, 571], [10, 589, 571], [10, 591, 426], [10, 593, 448], [10, 594, 571], [10, 596, 545], [10, 599, 448], [10, 602, 448], [10, 605, 448], [10, 606, 448], [10, 610, 425], [10, 615, 448], [10, 620, 571], [10, 621, 11], [10, 623, 426], [10, 624, 73], [10, 625, 73], [10, 632, 426], [10, 634, 448], [10, 635, 11], [10, 637, 571], [10, 638, 571], [10, 641, 11], [10, 643, 409], [10, 646, 448], [10, 647, 448], [10, 648, 409], [10, 649, 11], [10, 719, 39], [11, 16, 69], [11, 24, 39], [11, 28, 426], [11, 30, 39], [11, 36, 39], [11, 45, 613], [11, 62, 386], [11, 70, 73], [11, 71, 73], [11, 74, 426], [11, 75, 571], [11, 89, 73], [11, 96, 39], [11, 97, 39], [11, 98, 39], [11, 99, 39], [11, 108, 39], [11, 123, 571], [11, 124, 508], [11, 131, 73], [11, 132, 39], [11, 135, 39], [11, 139, 39], [11, 140, 73], [11, 146, 39], [11, 150, 73], [11, 152, 73], [11, 153, 39], [11, 154, 39], [11, 157, 571], [11, 158, 571], [11, 167, 426], [11, 177, 73], [11, 180, 571], [11, 191, 613], [11, 193, 73], [11, 196, 73], [11, 197, 39], [11, 199, 73], [11, 203, 39], [11, 205, 73], [11, 206, 73], [11, 211, 613], [11, 215, 39], [11, 227, 73], [11, 228, 39], [11, 237, 426], [11, 238, 571], [11, 241, 39], [11, 243, 73], [11, 244, 426], [11, 249, 73], [11, 257, 426], [11, 258, 73], [11, 263, 426], [11, 265, 73], [11, 270, 73], [11, 273, 571], [11, 274, 571], [11, 275, 508], [11, 283, 508], [11, 286, 508], [11, 289, 73], [11, 292, 73], [11, 297, 508], [11, 351, 39], [11, 355, 508], [11, 359, 39], [11, 361, 73], [11, 366, 426], [11, 368, 39], [11, 371, 613], [11, 388, 508], [11, 393, 73], [11, 394, 508], [11, 398, 73], [11, 405, 508], [11, 406, 508], [11, 408, 508], [11, 410, 508], [11, 411, 508], [11, 412, 508], [11, 413, 508], [11, 414, 508], [11, 416, 508], [11, 417, 508], [11, 418, 508], [11, 419, 508], [11, 420, 508], [11, 421, 508], [11, 422, 508], [11, 423, 508], [11, 425, 613], [11, 430, 73], [11, 431, 73], [11, 432, 73], [11, 435, 73], [11, 438, 508], [11, 441, 409], [11, 444, 73], [11, 445, 73], [11, 446, 73], [11, 449, 73], [11, 450, 73], [11, 451, 73], [11, 452, 73], [11, 454, 426], [11, 455, 426], [11, 456, 426], [11, 457, 426], [11, 458, 613], [11, 459, 613], [11, 460, 613], [11, 461, 613], [11, 462, 613], [11, 463, 613], [11, 470, 39], [11, 474, 73], [11, 484, 73], [11, 488, 571], [11, 489, 571], [11, 497, 73], [11, 503, 73], [11, 505, 426], [11, 508, 409], [11, 510, 571], [11, 511, 571], [11, 512, 508], [11, 513, 508], [11, 514, 508], [11, 515, 426], [11, 516, 426], [11, 517, 426], [11, 518, 73], [11, 519, 73], [11, 520, 443], [11, 524, 73], [11, 537, 613], [11, 539, 39], [11, 544, 508], [11, 545, 39], [11, 547, 571], [11, 548, 39], [11, 549, 73], [11, 550, 73], [11, 556, 39], [11, 557, 508], [11, 558, 426], [11, 567, 571], [11, 579, 571], [11, 580, 508], [11, 583, 73], [11, 585, 508], [11, 588, 571], [11, 589, 571], [11, 591, 426], [11, 593, 73], [11, 594, 571], [11, 596, 39], [11, 599, 73], [11, 602, 73], [11, 605, 73], [11, 606, 73], [11, 610, 613], [11, 615, 73], [11, 620, 571], [11, 623, 426], [11, 624, 73], [11, 625, 73], [11, 632, 426], [11, 634, 73], [11, 637, 571], [11, 638, 571], [11, 643, 508], [11, 646, 73], [11, 647, 73], [11, 648, 508], [11, 719, 39], [12, 15, 473], [12, 40, 473], [12, 41, 551], [12, 68, 473], [12, 101, 473], [12, 133, 473], [12, 142, 473], [12, 154, 473], [12, 157, 473], [12, 165, 33], [12, 168, 473], [12, 172, 473], [12, 176, 473], [12, 210, 473], [12, 214, 473], [12, 215, 473], [12, 242, 473], [12, 244, 473], [12, 264, 551], [12, 272, 473], [12, 291, 473], [12, 357, 473], [12, 395, 551], [12, 409, 473], [12, 417, 473], [12, 433, 551], [12, 519, 473], [12, 532, 551], [12, 555, 473], [12, 644, 473], [13, 15, 467], [13, 40, 272], [13, 68, 467], [13, 89, 520], [13, 101, 272], [13, 103, 595], [13, 133, 272], [13, 142, 272], [13, 154, 272], [13, 157, 272], [13, 165, 465], [13, 168, 467], [13, 172, 272], [13, 176, 272], [13, 177, 520], [13, 186, 595], [13, 193, 520], [13, 210, 272], [13, 214, 272], [13, 215, 272], [13, 242, 272], [13, 244, 272], [13, 261, 595], [13, 272, 467], [13, 291, 467], [13, 357, 467], [13, 390, 467], [13, 407, 467], [13, 409, 467], [13, 417, 272], [13, 449, 520], [13, 473, 467], [13, 486, 117], [13, 503, 520], [13, 518, 520], [13, 519, 467], [13, 555, 467], [13, 593, 520], [13, 644, 272], [13, 714, 467], [15, 15, 473], [15, 40, 473], [15, 41, 473], [15, 43, 473], [15, 46, 529], [15, 47, 529], [15, 61, 529], [15, 62, 467], [15, 63, 467], [15, 65, 529], [15, 66, 473], [15, 68, 473], [15, 78, 473], [15, 91, 529], [15, 93, 473], [15, 100, 473], [15, 101, 473], [15, 107, 473], [15, 110, 473], [15, 113, 529], [15, 117, 467], [15, 118, 473], [15, 120, 473], [15, 121, 529], [15, 125, 467], [15, 127, 473], [15, 133, 473], [15, 138, 473], [15, 142, 473], [15, 147, 473], [15, 151, 473], [15, 154, 473], [15, 156, 473], [15, 157, 473], [15, 160, 473], [15, 161, 473], [15, 165, 473], [15, 166, 473], [15, 168, 473], [15, 172, 473], [15, 176, 473], [15, 182, 473], [15, 185, 473], [15, 186, 467], [15, 188, 529], [15, 189, 529], [15, 195, 473], [15, 201, 529], [15, 202, 529], [15, 207, 467], [15, 210, 473], [15, 214, 473], [15, 215, 473], [15, 224, 473], [15, 225, 473], [15, 226, 473], [15, 231, 473], [15, 234, 473], [15, 235, 473], [15, 236, 473], [15, 239, 473], [15, 242, 473], [15, 244, 473], [15, 248, 529], [15, 250, 473], [15, 255, 529], [15, 256, 473], [15, 262, 473], [15, 266, 473], [15, 267, 473], [15, 272, 473], [15, 280, 473], [15, 282, 529], [15, 290, 473], [15, 291, 473], [15, 293, 473], [15, 294, 473], [15, 299, 473], [15, 300, 467], [15, 334, 301], [15, 352, 473], [15, 354, 473], [15, 357, 473], [15, 362, 473], [15, 369, 473], [15, 376, 473], [15, 389, 473], [15, 399, 473], [15, 403, 529], [15, 409, 473], [15, 417, 473], [15, 434, 473], [15, 464, 467], [15, 465, 467], [15, 466, 467], [15, 468, 467], [15, 469, 473], [15, 481, 529], [15, 483, 529], [15, 487, 529], [15, 491, 467], [15, 502, 473], [15, 519, 473], [15, 521, 467], [15, 522, 467], [15, 527, 529], [15, 528, 529], [15, 538, 467], [15, 552, 467], [15, 553, 473], [15, 554, 473], [15, 555, 473], [15, 559, 473], [15, 575, 529], [15, 577, 467], [15, 581, 467], [15, 586, 473], [15, 595, 467], [15, 597, 529], [15, 598, 529], [15, 604, 529], [15, 621, 473], [15, 629, 529], [15, 635, 473], [15, 636, 467], [15, 641, 473], [15, 642, 529], [15, 644, 473], [15, 649, 473], [16, 24, 470], [16, 30, 470], [16, 31, 69], [16, 39, 69], [16, 45, 462], [16, 73, 69], [16, 81, 69], [16, 89, 449], [16, 94, 69], [16, 97, 69], [16, 108, 470], [16, 122, 69], [16, 132, 470], [16, 135, 470], [16, 138, 69], [16, 139, 470], [16, 146, 470], [16, 153, 470], [16, 154, 470], [16, 168, 69], [16, 177, 449], [16, 191, 462], [16, 193, 449], [16, 197, 470], [16, 200, 69], [16, 203, 470], [16, 211, 462], [16, 215, 470], [16, 228, 470], [16, 241, 470], [16, 254, 22], [16, 296, 69], [16, 298, 69], [16, 353, 69], [16, 357, 69], [16, 359, 470], [16, 383, 69], [16, 386, 69], [16, 387, 149], [16, 409, 69], [16, 424, 69], [16, 425, 69], [16, 426, 69], [16, 427, 69], [16, 442, 69], [16, 443, 69], [16, 448, 69], [16, 459, 462], [16, 460, 462], [16, 461, 462], [16, 462, 458], [16, 463, 462], [16, 503, 449], [16, 537, 462], [16, 539, 470], [16, 545, 69], [16, 548, 470], [16, 555, 69], [16, 556, 470], [16, 561, 69], [16, 571, 69], [16, 603, 69], [16, 610, 462], [16, 706, 69], [16, 711, 69], [16, 712, 69], [17, 24, 470], [17, 30, 470], [17, 40, 401], [17, 41, 551], [17, 45, 462], [17, 89, 449], [17, 108, 470], [17, 122, 10], [17, 132, 470], [17, 135, 470], [17, 138, 10], [17, 139, 470], [17, 146, 470], [17, 153, 470], [17, 154, 470], [17, 167, 401], [17, 177, 449], [17, 191, 462], [17, 193, 449], [17, 197, 470], [17, 200, 10], [17, 203, 470], [17, 211, 462], [17, 215, 470], [17, 228, 470], [17, 241, 470], [17, 264, 551], [17, 283, 643], [17, 296, 10], [17, 298, 10], [17, 359, 470], [17, 387, 149], [17, 394, 643], [17, 395, 551], [17, 406, 643], [17, 410, 643], [17, 411, 643], [17, 412, 643], [17, 414, 643], [17, 416, 643], [17, 417, 643], [17, 418, 643], [17, 420, 643], [17, 421, 643], [17, 422, 643], [17, 425, 458], [17, 433, 551], [17, 448, 458], [17, 459, 462], [17, 460, 462], [17, 461, 462], [17, 462, 458], [17, 463, 462], [17, 503, 449], [17, 514, 643], [17, 532, 551], [17, 537, 462], [17, 539, 470], [17, 544, 643], [17, 548, 470], [17, 556, 470], [17, 558, 401], [17, 561, 10], [17, 580, 643], [17, 585, 643], [17, 591, 401], [17, 603, 10], [17, 610, 462], [18, 24, 470], [18, 30, 470], [18, 40, 401], [18, 41, 551], [18, 45, 462], [18, 89, 449], [18, 108, 470], [18, 122, 10], [18, 132, 470], [18, 135, 470], [18, 138, 10], [18, 139, 470], [18, 146, 470], [18, 153, 470], [18, 154, 470], [18, 167, 401], [18, 177, 449], [18, 191, 462], [18, 193, 449], [18, 197, 470], [18, 200, 10], [18, 203, 470], [18, 211, 462], [18, 215, 470], [18, 228, 470], [18, 241, 470], [18, 264, 551], [18, 283, 643], [18, 296, 10], [18, 298, 10], [18, 359, 470], [18, 387, 149], [18, 394, 643], [18, 395, 551], [18, 406, 643], [18, 410, 643], [18, 411, 643], [18, 412, 643], [18, 414, 643], [18, 416, 643], [18, 417, 643], [18, 418, 643], [18, 420, 643], [18, 421, 643], [18, 422, 643], [18, 425, 458], [18, 433, 551], [18, 448, 458], [18, 459, 462], [18, 460, 462], [18, 461, 462], [18, 462, 458], [18, 463, 462], [18, 503, 449], [18, 514, 643], [18, 532, 551], [18, 537, 462], [18, 539, 470], [18, 544, 643], [18, 548, 470], [18, 556, 470], [18, 558, 401], [18, 561, 10], [18, 580, 643], [18, 585, 643], [18, 591, 401], [18, 603, 10], [18, 610, 462], [19, 24, 470], [19, 30, 470], [19, 40, 401], [19, 41, 551], [19, 45, 462], [19, 89, 449], [19, 108, 470], [19, 122, 10], [19, 132, 470], [19, 135, 470], [19, 138, 10], [19, 139, 470], [19, 146, 470], [19, 153, 470], [19, 154, 470], [19, 167, 401], [19, 177, 449], [19, 191, 462], [19, 193, 449], [19, 197, 470], [19, 200, 10], [19, 203, 470], [19, 211, 462], [19, 215, 470], [19, 228, 470], [19, 241, 470], [19, 264, 551], [19, 283, 643], [19, 296, 10], [19, 298, 10], [19, 359, 470], [19, 387, 149], [19, 394, 643], [19, 395, 551], [19, 406, 643], [19, 410, 643], [19, 411, 643], [19, 412, 643], [19, 414, 643], [19, 416, 643], [19, 417, 643], [19, 418, 643], [19, 420, 643], [19, 421, 643], [19, 422, 643], [19, 425, 458], [19, 433, 551], [19, 448, 458], [19, 459, 462], [19, 460, 462], [19, 461, 462], [19, 462, 458], [19, 463, 462], [19, 503, 449], [19, 514, 643], [19, 532, 551], [19, 537, 462], [19, 539, 470], [19, 544, 643], [19, 548, 470], [19, 556, 470], [19, 558, 401], [19, 561, 10], [19, 580, 643], [19, 585, 643], [19, 591, 401], [19, 603, 10], [19, 610, 462], [20, 24, 470], [20, 30, 470], [20, 40, 401], [20, 41, 551], [20, 45, 462], [20, 89, 449], [20, 108, 470], [20, 122, 10], [20, 132, 470], [20, 135, 470], [20, 138, 10], [20, 139, 470], [20, 146, 470], [20, 153, 470], [20, 154, 470], [20, 167, 401], [20, 177, 449], [20, 191, 462], [20, 193, 449], [20, 197, 470], [20, 200, 10], [20, 203, 470], [20, 211, 462], [20, 215, 470], [20, 228, 470], [20, 241, 470], [20, 264, 551], [20, 283, 643], [20, 296, 10], [20, 298, 10], [20, 359, 470], [20, 387, 149], [20, 394, 643], [20, 395, 551], [20, 406, 643], [20, 410, 643], [20, 411, 643], [20, 412, 643], [20, 414, 643], [20, 416, 643], [20, 417, 643], [20, 418, 643], [20, 420, 643], [20, 421, 643], [20, 422, 643], [20, 425, 458], [20, 433, 551], [20, 448, 458], [20, 459, 462], [20, 460, 462], [20, 461, 462], [20, 462, 458], [20, 463, 462], [20, 503, 449], [20, 514, 643], [20, 532, 551], [20, 537, 462], [20, 539, 470], [20, 544, 643], [20, 548, 470], [20, 556, 470], [20, 558, 401], [20, 561, 10], [20, 580, 643], [20, 585, 643], [20, 591, 401], [20, 603, 10], [20, 610, 462], [21, 24, 470], [21, 30, 470], [21, 40, 401], [21, 41, 551], [21, 45, 462], [21, 89, 449], [21, 108, 470], [21, 122, 10], [21, 132, 470], [21, 135, 470], [21, 138, 10], [21, 139, 470], [21, 146, 470], [21, 153, 470], [21, 154, 470], [21, 167, 401], [21, 177, 449], [21, 191, 462], [21, 193, 449], [21, 197, 470], [21, 200, 10], [21, 203, 470], [21, 211, 462], [21, 215, 470], [21, 228, 470], [21, 241, 470], [21, 264, 551], [21, 283, 643], [21, 296, 10], [21, 298, 10], [21, 359, 470], [21, 387, 149], [21, 394, 643], [21, 395, 551], [21, 406, 643], [21, 410, 643], [21, 411, 643], [21, 412, 643], [21, 414, 643], [21, 416, 643], [21, 417, 643], [21, 418, 643], [21, 420, 643], [21, 421, 643], [21, 422, 643], [21, 425, 458], [21, 433, 551], [21, 448, 458], [21, 459, 462], [21, 460, 462], [21, 461, 462], [21, 462, 458], [21, 463, 462], [21, 503, 449], [21, 514, 643], [21, 532, 551], [21, 537, 462], [21, 539, 470], [21, 544, 643], [21, 548, 470], [21, 556, 470], [21, 558, 401], [21, 561, 10], [21, 580, 643], [21, 585, 643], [21, 591, 401], [21, 603, 10], [21, 610, 462], [22, 31, 72], [22, 82, 217], [23, 60, 617], [23, 128, 483], [23, 147, 4], [23, 175, 483], [23, 189, 483], [23, 198, 483], [23, 208, 483], [23, 229, 483], [23, 230, 617], [23, 247, 230], [23, 251, 230], [23, 253, 483], [23, 260, 483], [23, 264, 483], [23, 395, 483], [23, 396, 483], [23, 436, 230], [23, 439, 617], [23, 494, 617], [23, 507, 617], [23, 540, 483], [23, 542, 230], [23, 543, 230], [23, 546, 230], [23, 582, 483], [23, 601, 483], [23, 608, 483], [23, 616, 483], [23, 626, 230], [23, 628, 483], [23, 631, 483], [23, 633, 483], [24, 28, 457], [24, 31, 97], [24, 34, 470], [24, 40, 154], [24, 41, 96], [24, 42, 470], [24, 58, 9], [24, 59, 564], [24, 73, 39], [24, 75, 228], [24, 81, 545], [24, 94, 545], [24, 97, 545], [24, 100, 30], [24, 101, 215], [24, 104, 470], [24, 107, 30], [24, 108, 36], [24, 110, 30], [24, 114, 470], [24, 118, 30], [24, 120, 96], [24, 122, 97], [24, 123, 228], [24, 128, 470], [24, 129, 470], [24, 138, 97], [24, 142, 470], [24, 143, 470], [24, 144, 470], [24, 145, 470], [24, 147, 30], [24, 151, 96], [24, 154, 215], [24, 156, 30], [24, 157, 228], [24, 158, 228], [24, 160, 30], [24, 161, 30], [24, 165, 96], [24, 166, 30], [24, 167, 457], [24, 168, 97], [24, 172, 30], [24, 174, 470], [24, 176, 215], [24, 179, 470], [24, 180, 228], [24, 182, 30], [24, 183, 470], [24, 184, 470], [24, 185, 30], [24, 190, 470], [24, 195, 30], [24, 200, 97], [24, 202, 9], [24, 210, 154], [24, 213, 470], [24, 214, 30], [24, 216, 470], [24, 220, 470], [24, 224, 30], [24, 225, 96], [24, 226, 30], [24, 231, 30], [24, 235, 30], [24, 236, 30], [24, 237, 457], [24, 238, 228], [24, 239, 30], [24, 242, 154], [24, 244, 457], [24, 247, 539], [24, 250, 30], [24, 253, 470], [24, 256, 96], [24, 257, 457], [24, 259, 470], [24, 262, 30], [24, 263, 457], [24, 266, 30], [24, 267, 30], [24, 268, 470], [24, 273, 228], [24, 274, 228], [24, 280, 30], [24, 282, 642], [24, 284, 470], [24, 290, 30], [24, 293, 30], [24, 294, 96], [24, 296, 97], [24, 298, 97], [24, 299, 96], [24, 352, 96], [24, 353, 97], [24, 354, 96], [24, 357, 545], [24, 362, 30], [24, 366, 457], [24, 387, 470], [24, 399, 30], [24, 409, 39], [24, 417, 215], [24, 424, 39], [24, 425, 545], [24, 428, 470], [24, 436, 539], [24, 448, 545], [24, 455, 457], [24, 469, 30], [24, 486, 470], [24, 488, 228], [24, 489, 99], [24, 502, 96], [24, 505, 457], [24, 510, 228], [24, 511, 99], [24, 515, 457], [24, 516, 457], [24, 527, 9], [24, 530, 470], [24, 541, 9], [24, 545, 39], [24, 547, 228], [24, 553, 96], [24, 555, 39], [24, 558, 457], [24, 559, 96], [24, 561, 97], [24, 567, 99], [24, 574, 470], [24, 579, 228], [24, 586, 30], [24, 588, 228], [24, 589, 228], [24, 591, 457], [24, 603, 97], [24, 612, 470], [24, 620, 99], [24, 628, 470], [24, 635, 30], [24, 637, 99], [24, 641, 96], [24, 644, 154], [24, 649, 96], [24, 712, 39], [25, 103, 22], [25, 122, 31], [25, 138, 31], [25, 180, 594], [25, 200, 31], [25, 280, 641], [25, 296, 31], [25, 298, 31], [25, 561, 31], [25, 603, 31], [26, 91, 92], [26, 138, 4], [28, 31, 426], [28, 40, 244], [28, 62, 531], [28, 63, 531], [28, 73, 426], [28, 81, 426], [28, 89, 518], [28, 90, 531], [28, 94, 426], [28, 97, 426], [28, 100, 456], [28, 101, 244], [28, 107, 456], [28, 108, 457], [28, 109, 531], [28, 110, 456], [28, 118, 456], [28, 120, 456], [28, 122, 426], [28, 128, 531], [28, 129, 531], [28, 135, 457], [28, 138, 426], [28, 139, 457], [28, 146, 457], [28, 147, 456], [28, 151, 456], [28, 153, 457], [28, 154, 457], [28, 156, 456], [28, 157, 244], [28, 160, 456], [28, 161, 456], [28, 166, 456], [28, 168, 426], [28, 172, 456], [28, 176, 244], [28, 177, 518], [28, 180, 531], [28, 182, 456], [28, 185, 456], [28, 192, 531], [28, 193, 518], [28, 195, 456], [28, 197, 457], [28, 200, 426], [28, 203, 457], [28, 210, 244], [28, 214, 456], [28, 215, 457], [28, 216, 531], [28, 224, 456], [28, 226, 456], [28, 228, 457], [28, 231, 456], [28, 234, 531], [28, 235, 456], [28, 236, 456], [28, 239, 531], [28, 242, 244], [28, 243, 531], [28, 249, 531], [28, 250, 456], [28, 251, 531], [28, 252, 531], [28, 253, 531], [28, 256, 456], [28, 260, 531], [28, 262, 456], [28, 266, 531], [28, 267, 456], [28, 280, 531], [28, 290, 456], [28, 293, 456], [28, 294, 456], [28, 296, 426], [28, 298, 426], [28, 299, 531], [28, 352, 531], [28, 353, 426], [28, 354, 456], [28, 357, 426], [28, 359, 457], [28, 362, 456], [28, 363, 531], [28, 395, 531], [28, 399, 456], [28, 409, 426], [28, 417, 244], [28, 424, 426], [28, 425, 426], [28, 428, 531], [28, 429, 531], [28, 430, 531], [28, 431, 531], [28, 432, 531], [28, 433, 531], [28, 434, 531], [28, 435, 531], [28, 448, 426], [28, 449, 518], [28, 469, 456], [28, 494, 531], [28, 503, 518], [28, 530, 531], [28, 532, 531], [28, 539, 457], [28, 545, 426], [28, 548, 457], [28, 551, 531], [28, 553, 456], [28, 555, 426], [28, 556, 457], [28, 559, 456], [28, 561, 426], [28, 574, 531], [28, 582, 531], [28, 586, 456], [28, 592, 531], [28, 593, 518], [28, 594, 531], [28, 600, 531], [28, 603, 426], [28, 612, 531], [28, 618, 531], [28, 621, 531], [28, 622, 531], [28, 625, 531], [28, 626, 531], [28, 627, 531], [28, 628, 531], [28, 631, 531], [28, 635, 531], [28, 638, 531], [28, 641, 531], [28, 644, 244], [28, 649, 531], [28, 712, 426], [30, 31, 97], [30, 34, 470], [30, 41, 96], [30, 42, 470], [30, 59, 564], [30, 73, 39], [30, 75, 99], [30, 81, 545], [30, 94, 545], [30, 97, 545], [30, 100, 96], [30, 104, 470], [30, 107, 96], [30, 108, 36], [30, 110, 96], [30, 114, 470], [30, 118, 96], [30, 120, 96], [30, 122, 97], [30, 123, 99], [30, 128, 470], [30, 129, 470], [30, 138, 97], [30, 142, 470], [30, 143, 470], [30, 144, 470], [30, 145, 470], [30, 147, 96], [30, 151, 96], [30, 156, 96], [30, 157, 99], [30, 158, 99], [30, 160, 96], [30, 161, 96], [30, 165, 96], [30, 166, 96], [30, 168, 97], [30, 172, 96], [30, 174, 470], [30, 179, 470], [30, 180, 99], [30, 182, 96], [30, 183, 470], [30, 184, 470], [30, 185, 96], [30, 190, 470], [30, 195, 96], [30, 200, 97], [30, 213, 470], [30, 214, 96], [30, 216, 470], [30, 220, 470], [30, 224, 96], [30, 225, 96], [30, 226, 96], [30, 231, 96], [30, 235, 96], [30, 236, 96], [30, 238, 99], [30, 239, 96], [30, 250, 96], [30, 253, 470], [30, 256, 96], [30, 259, 470], [30, 262, 96], [30, 266, 96], [30, 267, 96], [30, 268, 470], [30, 273, 99], [30, 274, 99], [30, 280, 96], [30, 284, 470], [30, 290, 96], [30, 293, 96], [30, 294, 96], [30, 296, 97], [30, 298, 97], [30, 299, 96], [30, 352, 96], [30, 353, 97], [30, 354, 96], [30, 357, 545], [30, 362, 96], [30, 387, 470], [30, 399, 96], [30, 409, 39], [30, 424, 39], [30, 425, 545], [30, 428, 470], [30, 448, 545], [30, 469, 96], [30, 486, 470], [30, 488, 99], [30, 489, 99], [30, 502, 96], [30, 510, 99], [30, 511, 99], [30, 530, 470], [30, 545, 39], [30, 547, 99], [30, 553, 96], [30, 555, 39], [30, 559, 96], [30, 561, 97], [30, 567, 99], [30, 574, 470], [30, 579, 99], [30, 586, 96], [30, 588, 99], [30, 589, 99], [30, 603, 97], [30, 612, 470], [30, 620, 99], [30, 628, 470], [30, 635, 96], [30, 637, 99], [30, 641, 96], [30, 649, 96], [30, 712, 39], [31, 34, 84], [31, 36, 97], [31, 41, 11], [31, 43, 11], [31, 45, 425], [31, 62, 386], [31, 66, 11], [31, 70, 448], [31, 71, 448], [31, 74, 426], [31, 75, 571], [31, 78, 11], [31, 89, 448], [31, 93, 11], [31, 96, 97], [31, 97, 545], [31, 98, 97], [31, 99, 39], [31, 100, 11], [31, 107, 11], [31, 108, 97], [31, 110, 11], [31, 118, 11], [31, 120, 11], [31, 123, 571], [31, 124, 409], [31, 127, 11], [31, 131, 73], [31, 132, 97], [31, 135, 97], [31, 138, 11], [31, 139, 97], [31, 140, 448], [31, 146, 97], [31, 147, 11], [31, 150, 73], [31, 151, 11], [31, 152, 448], [31, 153, 97], [31, 154, 97], [31, 156, 11], [31, 157, 571], [31, 158, 571], [31, 160, 11], [31, 161, 11], [31, 165, 11], [31, 166, 11], [31, 167, 426], [31, 172, 11], [31, 177, 448], [31, 180, 571], [31, 182, 11], [31, 185, 11], [31, 191, 425], [31, 193, 448], [31, 195, 11], [31, 196, 448], [31, 197, 97], [31, 199, 448], [31, 203, 97], [31, 205, 448], [31, 206, 448], [31, 211, 425], [31, 214, 11], [31, 215, 97], [31, 224, 11], [31, 225, 11], [31, 226, 11], [31, 227, 448], [31, 228, 97], [31, 231, 11], [31, 234, 11], [31, 235, 11], [31, 236, 11], [31, 237, 426], [31, 238, 571], [31, 239, 11], [31, 241, 97], [31, 243, 448], [31, 244, 426], [31, 249, 448], [31, 250, 11], [31, 256, 11], [31, 257, 426], [31, 258, 448], [31, 262, 11], [31, 263, 426], [31, 265, 448], [31, 266, 11], [31, 267, 11], [31, 270, 448], [31, 273, 571], [31, 274, 571], [31, 275, 409], [31, 280, 11], [31, 283, 409], [31, 286, 409], [31, 289, 448], [31, 290, 11], [31, 292, 448], [31, 293, 11], [31, 294, 11], [31, 297, 409], [31, 299, 11], [31, 351, 97], [31, 352, 11], [31, 354, 11], [31, 355, 409], [31, 359, 97], [31, 361, 448], [31, 362, 11], [31, 366, 426], [31, 368, 545], [31, 369, 11], [31, 371, 613], [31, 388, 409], [31, 393, 448], [31, 394, 409], [31, 398, 448], [31, 399, 11], [31, 405, 409], [31, 406, 409], [31, 408, 409], [31, 410, 409], [31, 411, 409], [31, 412, 409], [31, 413, 409], [31, 414, 409], [31, 416, 409], [31, 417, 409], [31, 418, 409], [31, 419, 409], [31, 420, 409], [31, 421, 409], [31, 422, 409], [31, 423, 409], [31, 425, 613], [31, 430, 448], [31, 431, 448], [31, 432, 448], [31, 435, 448], [31, 438, 409], [31, 441, 409], [31, 444, 448], [31, 445, 448], [31, 446, 448], [31, 449, 448], [31, 450, 448], [31, 451, 448], [31, 452, 448], [31, 454, 426], [31, 455, 426], [31, 456, 426], [31, 457, 426], [31, 458, 613], [31, 459, 425], [31, 460, 425], [31, 461, 425], [31, 462, 425], [31, 463, 425], [31, 469, 11], [31, 470, 97], [31, 474, 448], [31, 484, 448], [31, 488, 571], [31, 489, 571], [31, 497, 448], [31, 502, 11], [31, 503, 448], [31, 505, 426], [31, 508, 409], [31, 510, 571], [31, 511, 571], [31, 512, 409], [31, 513, 409], [31, 514, 409], [31, 515, 426], [31, 516, 426], [31, 517, 426], [31, 518, 448], [31, 519, 73], [31, 520, 443], [31, 524, 448], [31, 537, 425], [31, 539, 97], [31, 544, 409], [31, 545, 39], [31, 547, 571], [31, 548, 97], [31, 549, 448], [31, 550, 448], [31, 553, 11], [31, 554, 11], [31, 556, 97], [31, 557, 409], [31, 558, 426], [31, 559, 11], [31, 567, 571], [31, 579, 571], [31, 580, 409], [31, 583, 448], [31, 585, 409], [31, 586, 11], [31, 588, 571], [31, 589, 571], [31, 591, 426], [31, 593, 448], [31, 594, 571], [31, 596, 545], [31, 599, 448], [31, 602, 448], [31, 605, 448], [31, 606, 448], [31, 610, 425], [31, 615, 448], [31, 620, 571], [31, 621, 11], [31, 623, 426], [31, 624, 73], [31, 625, 73], [31, 632, 426], [31, 634, 448], [31, 635, 11], [31, 637, 571], [31, 638, 571], [31, 641, 11], [31, 643, 409], [31, 646, 448], [31, 647, 448], [31, 648, 409], [31, 649, 11], [31, 719, 39], [32, 124, 508], [32, 275, 508], [32, 283, 508], [32, 286, 508], [32, 297, 508], [32, 355, 508], [32, 388, 508], [32, 394, 508], [32, 405, 508], [32, 406, 508], [32, 408, 508], [32, 410, 508], [32, 411, 508], [32, 412, 508], [32, 413, 508], [32, 414, 508], [32, 416, 508], [32, 417, 508], [32, 418, 508], [32, 419, 508], [32, 420, 508], [32, 421, 508], [32, 422, 508], [32, 423, 508], [32, 438, 508], [32, 512, 508], [32, 513, 508], [32, 514, 508], [32, 544, 508], [32, 557, 508], [32, 580, 508], [32, 585, 508], [32, 643, 508], [32, 648, 508], [34, 40, 401], [34, 41, 551], [34, 45, 462], [34, 89, 449], [34, 108, 470], [34, 122, 10], [34, 132, 470], [34, 135, 470], [34, 138, 10], [34, 139, 470], [34, 146, 470], [34, 153, 470], [34, 154, 470], [34, 167, 401], [34, 177, 449], [34, 191, 462], [34, 193, 449], [34, 197, 470], [34, 200, 10], [34, 203, 470], [34, 211, 462], [34, 215, 470], [34, 228, 470], [34, 241, 470], [34, 264, 551], [34, 283, 643], [34, 296, 10], [34, 298, 10], [34, 359, 470], [34, 387, 149], [34, 394, 643], [34, 395, 551], [34, 406, 643], [34, 410, 643], [34, 411, 643], [34, 412, 643], [34, 414, 643], [34, 416, 643], [34, 417, 643], [34, 418, 643], [34, 420, 643], [34, 421, 643], [34, 422, 643], [34, 425, 458], [34, 433, 551], [34, 448, 458], [34, 459, 462], [34, 460, 462], [34, 461, 462], [34, 462, 458], [34, 463, 462], [34, 503, 449], [34, 514, 643], [34, 532, 551], [34, 537, 462], [34, 539, 470], [34, 544, 643], [34, 548, 470], [34, 556, 470], [34, 558, 401], [34, 561, 10], [34, 580, 643], [34, 585, 643], [34, 591, 401], [34, 603, 10], [34, 610, 462], [36, 59, 564], [36, 73, 39], [36, 75, 99], [36, 81, 545], [36, 94, 545], [36, 97, 545], [36, 122, 97], [36, 123, 99], [36, 138, 97], [36, 157, 99], [36, 158, 99], [36, 168, 97], [36, 180, 99], [36, 200, 97], [36, 238, 99], [36, 273, 99], [36, 274, 99], [36, 296, 97], [36, 298, 97], [36, 353, 97], [36, 357, 545], [36, 409, 39], [36, 424, 39], [36, 425, 545], [36, 448, 545], [36, 488, 99], [36, 489, 99], [36, 510, 99], [36, 511, 99], [36, 545, 39], [36, 547, 99], [36, 555, 39], [36, 561, 97], [36, 567, 99], [36, 579, 99], [36, 588, 99], [36, 589, 99], [36, 603, 97], [36, 620, 99], [36, 637, 99], [36, 712, 39], [37, 45, 613], [37, 191, 613], [37, 211, 613], [37, 371, 613], [37, 425, 613], [37, 458, 613], [37, 459, 613], [37, 460, 613], [37, 461, 613], [37, 462, 613], [37, 463, 613], [37, 537, 613], [37, 610, 613], [38, 39, 37], [39, 45, 613], [39, 75, 571], [39, 123, 571], [39, 157, 571], [39, 158, 571], [39, 180, 571], [39, 191, 613], [39, 211, 613], [39, 238, 571], [39, 273, 571], [39, 274, 571], [39, 371, 613], [39, 425, 613], [39, 458, 613], [39, 459, 613], [39, 460, 613], [39, 461, 613], [39, 462, 613], [39, 463, 613], [39, 488, 571], [39, 489, 571], [39, 510, 571], [39, 511, 571], [39, 537, 613], [39, 547, 571], [39, 567, 571], [39, 579, 571], [39, 588, 571], [39, 589, 571], [39, 594, 571], [39, 610, 613], [39, 620, 571], [39, 637, 571], [39, 638, 571], [40, 41, 15], [40, 43, 15], [40, 46, 529], [40, 47, 529], [40, 61, 529], [40, 62, 467], [40, 63, 467], [40, 65, 529], [40, 66, 15], [40, 70, 519], [40, 78, 15], [40, 89, 593], [40, 91, 529], [40, 93, 15], [40, 100, 133], [40, 104, 401], [40, 107, 133], [40, 108, 215], [40, 110, 15], [40, 113, 529], [40, 115, 401], [40, 117, 467], [40, 118, 133], [40, 120, 15], [40, 121, 529], [40, 123, 157], [40, 125, 467], [40, 126, 4], [40, 127, 15], [40, 129, 401], [40, 135, 154], [40, 138, 15], [40, 139, 215], [40, 146, 215], [40, 147, 133], [40, 151, 15], [40, 153, 215], [40, 154, 215], [40, 156, 133], [40, 160, 133], [40, 161, 133], [40, 165, 15], [40, 166, 133], [40, 167, 244], [40, 172, 133], [40, 177, 593], [40, 179, 401], [40, 182, 133], [40, 185, 133], [40, 186, 272], [40, 188, 529], [40, 189, 529], [40, 190, 401], [40, 193, 593], [40, 195, 133], [40, 197, 154], [40, 201, 529], [40, 202, 529], [40, 203, 154], [40, 207, 272], [40, 214, 133], [40, 220, 401], [40, 224, 133], [40, 225, 15], [40, 226, 133], [40, 231, 133], [40, 234, 15], [40, 235, 133], [40, 236, 133], [40, 237, 244], [40, 239, 133], [40, 248, 529], [40, 250, 133], [40, 253, 401], [40, 255, 529], [40, 256, 15], [40, 257, 244], [40, 259, 401], [40, 262, 133], [40, 263, 244], [40, 266, 133], [40, 267, 133], [40, 268, 401], [40, 272, 467], [40, 273, 157], [40, 274, 157], [40, 280, 133], [40, 282, 529], [40, 290, 15], [40, 293, 15], [40, 294, 15], [40, 299, 15], [40, 300, 272], [40, 352, 15], [40, 354, 15], [40, 362, 133], [40, 366, 244], [40, 369, 15], [40, 376, 473], [40, 387, 401], [40, 389, 473], [40, 399, 133], [40, 403, 529], [40, 434, 15], [40, 449, 593], [40, 464, 467], [40, 465, 467], [40, 466, 467], [40, 468, 272], [40, 469, 133], [40, 481, 529], [40, 483, 529], [40, 487, 529], [40, 488, 157], [40, 491, 467], [40, 502, 15], [40, 503, 593], [40, 505, 244], [40, 516, 244], [40, 521, 467], [40, 522, 467], [40, 527, 529], [40, 528, 529], [40, 530, 401], [40, 538, 272], [40, 547, 157], [40, 548, 154], [40, 551, 401], [40, 552, 272], [40, 553, 15], [40, 554, 15], [40, 556, 215], [40, 558, 244], [40, 559, 15], [40, 574, 401], [40, 575, 529], [40, 577, 467], [40, 578, 401], [40, 581, 467], [40, 586, 133], [40, 589, 157], [40, 591, 244], [40, 595, 467], [40, 597, 529], [40, 598, 529], [40, 604, 529], [40, 621, 15], [40, 628, 401], [40, 629, 529], [40, 635, 133], [40, 636, 467], [40, 641, 15], [40, 642, 529], [40, 649, 15], [41, 68, 473], [41, 81, 11], [41, 83, 551], [41, 94, 11], [41, 97, 11], [41, 98, 96], [41, 101, 15], [41, 102, 551], [41, 103, 551], [41, 104, 551], [41, 108, 96], [41, 111, 551], [41, 112, 551], [41, 115, 551], [41, 122, 11], [41, 127, 551], [41, 129, 551], [41, 132, 96], [41, 133, 15], [41, 135, 96], [41, 136, 551], [41, 138, 11], [41, 139, 96], [41, 142, 15], [41, 146, 551], [41, 148, 551], [41, 149, 551], [41, 153, 96], [41, 154, 96], [41, 157, 15], [41, 164, 551], [41, 165, 33], [41, 168, 15], [41, 169, 551], [41, 172, 15], [41, 173, 551], [41, 175, 551], [41, 176, 15], [41, 178, 551], [41, 179, 551], [41, 182, 551], [41, 190, 551], [41, 197, 96], [41, 200, 11], [41, 203, 96], [41, 210, 15], [41, 214, 15], [41, 215, 96], [41, 220, 551], [41, 224, 551], [41, 228, 96], [41, 231, 551], [41, 233, 551], [41, 234, 551], [41, 236, 551], [41, 239, 551], [41, 241, 96], [41, 242, 15], [41, 244, 15], [41, 253, 551], [41, 259, 551], [41, 267, 551], [41, 268, 551], [41, 269, 551], [41, 271, 551], [41, 272, 15], [41, 279, 551], [41, 281, 551], [41, 283, 413], [41, 286, 551], [41, 288, 551], [41, 291, 15], [41, 296, 11], [41, 297, 413], [41, 298, 11], [41, 299, 495], [41, 351, 96], [41, 353, 11], [41, 357, 15], [41, 359, 96], [41, 379, 551], [41, 387, 551], [41, 388, 551], [41, 394, 413], [41, 405, 413], [41, 406, 413], [41, 409, 473], [41, 410, 413], [41, 411, 413], [41, 412, 413], [41, 414, 413], [41, 416, 413], [41, 417, 15], [41, 418, 413], [41, 420, 413], [41, 421, 413], [41, 422, 413], [41, 425, 11], [41, 448, 11], [41, 470, 96], [41, 512, 413], [41, 514, 413], [41, 519, 15], [41, 530, 551], [41, 539, 96], [41, 544, 413], [41, 545, 11], [41, 548, 96], [41, 554, 551], [41, 555, 15], [41, 556, 96], [41, 557, 413], [41, 561, 11], [41, 563, 551], [41, 574, 551], [41, 578, 551], [41, 580, 413], [41, 585, 413], [41, 600, 551], [41, 603, 11], [41, 618, 551], [41, 621, 551], [41, 628, 551], [41, 643, 413], [41, 644, 15], [41, 649, 551], [42, 45, 462], [42, 89, 449], [42, 108, 470], [42, 132, 470], [42, 135, 470], [42, 139, 470], [42, 146, 470], [42, 153, 470], [42, 154, 470], [42, 177, 449], [42, 191, 462], [42, 193, 449], [42, 197, 470], [42, 203, 470], [42, 211, 462], [42, 215, 470], [42, 228, 470], [42, 241, 470], [42, 359, 470], [42, 387, 149], [42, 425, 458], [42, 448, 458], [42, 459, 462], [42, 460, 462], [42, 461, 462], [42, 462, 458], [42, 463, 462], [42, 503, 449], [42, 537, 462], [42, 539, 470], [42, 548, 470], [42, 556, 470], [42, 610, 462], [43, 68, 473], [43, 81, 11], [43, 94, 11], [43, 97, 11], [43, 101, 15], [43, 122, 11], [43, 133, 15], [43, 138, 11], [43, 142, 15], [43, 154, 15], [43, 157, 15], [43, 165, 33], [43, 168, 15], [43, 172, 15], [43, 176, 15], [43, 200, 11], [43, 210, 15], [43, 214, 15], [43, 215, 15], [43, 242, 15], [43, 244, 15], [43, 272, 15], [43, 291, 15], [43, 296, 11], [43, 298, 11], [43, 353, 11], [43, 357, 15], [43, 409, 473], [43, 417, 15], [43, 425, 11], [43, 448, 11], [43, 519, 15], [43, 545, 11], [43, 555, 15], [43, 561, 11], [43, 603, 11], [43, 644, 15], [44, 45, 458], [44, 191, 458], [44, 211, 458], [44, 299, 495], [44, 425, 458], [44, 448, 458], [44, 459, 458], [44, 460, 458], [44, 461, 458], [44, 462, 458], [44, 463, 458], [44, 537, 458], [44, 610, 458], [44, 649, 495], [45, 69, 613], [45, 70, 460], [45, 71, 460], [45, 73, 613], [45, 81, 613], [45, 82, 613], [45, 89, 460], [45, 94, 613], [45, 97, 613], [45, 104, 462], [45, 106, 458], [45, 113, 459], [45, 114, 462], [45, 115, 462], [45, 121, 459], [45, 122, 425], [45, 128, 462], [45, 129, 462], [45, 138, 425], [45, 140, 460], [45, 142, 462], [45, 143, 462], [45, 144, 462], [45, 145, 462], [45, 152, 460], [45, 155, 459], [45, 159, 459], [45, 168, 425], [45, 170, 136], [45, 174, 462], [45, 177, 460], [45, 179, 462], [45, 183, 462], [45, 184, 462], [45, 187, 459], [45, 188, 459], [45, 189, 459], [45, 190, 462], [45, 193, 460], [45, 196, 460], [45, 199, 460], [45, 200, 425], [45, 202, 459], [45, 205, 460], [45, 206, 460], [45, 212, 459], [45, 213, 462], [45, 216, 462], [45, 220, 462], [45, 227, 460], [45, 243, 460], [45, 252, 459], [45, 253, 462], [45, 255, 459], [45, 258, 460], [45, 259, 462], [45, 265, 460], [45, 268, 462], [45, 270, 460], [45, 282, 459], [45, 284, 462], [45, 289, 460], [45, 292, 460], [45, 296, 425], [45, 298, 425], [45, 353, 425], [45, 357, 613], [45, 358, 613], [45, 361, 460], [45, 363, 462], [45, 383, 613], [45, 384, 459], [45, 386, 613], [45, 387, 462], [45, 393, 460], [45, 398, 460], [45, 409, 613], [45, 424, 613], [45, 425, 613], [45, 426, 613], [45, 427, 613], [45, 428, 462], [45, 431, 460], [45, 432, 460], [45, 433, 462], [45, 435, 460], [45, 442, 613], [45, 443, 613], [45, 444, 460], [45, 445, 460], [45, 446, 460], [45, 448, 613], [45, 449, 460], [45, 450, 460], [45, 451, 460], [45, 452, 460], [45, 474, 460], [45, 481, 459], [45, 484, 460], [45, 486, 462], [45, 493, 458], [45, 495, 458], [45, 496, 459], [45, 497, 460], [45, 503, 460], [45, 524, 460], [45, 525, 462], [45, 527, 459], [45, 530, 462], [45, 541, 459], [45, 545, 613], [45, 549, 460], [45, 550, 460], [45, 555, 613], [45, 561, 425], [45, 571, 613], [45, 574, 462], [45, 578, 462], [45, 583, 460], [45, 598, 459], [45, 602, 460], [45, 603, 425], [45, 604, 459], [45, 605, 460], [45, 606, 460], [45, 612, 462], [45, 615, 460], [45, 619, 458], [45, 622, 458], [45, 628, 462], [45, 629, 459], [45, 631, 458], [45, 634, 460], [45, 642, 459], [45, 646, 460], [45, 706, 613], [45, 711, 613], [45, 712, 613], [46, 60, 617], [46, 62, 627], [46, 68, 529], [46, 75, 487], [46, 90, 627], [46, 100, 64], [46, 101, 529], [46, 107, 64], [46, 109, 627], [46, 110, 64], [46, 118, 64], [46, 120, 64], [46, 123, 487], [46, 128, 627], [46, 129, 627], [46, 133, 529], [46, 138, 64], [46, 142, 529], [46, 147, 64], [46, 151, 64], [46, 154, 529], [46, 155, 587], [46, 156, 64], [46, 157, 529], [46, 158, 487], [46, 160, 64], [46, 161, 64], [46, 166, 64], [46, 168, 529], [46, 172, 529], [46, 175, 483], [46, 176, 529], [46, 180, 627], [46, 182, 64], [46, 185, 64], [46, 189, 483], [46, 192, 627], [46, 195, 64], [46, 198, 483], [46, 208, 483], [46, 210, 529], [46, 214, 529], [46, 215, 529], [46, 216, 627], [46, 224, 64], [46, 226, 64], [46, 229, 483], [46, 230, 617], [46, 231, 64], [46, 234, 627], [46, 235, 64], [46, 236, 64], [46, 238, 487], [46, 239, 627], [46, 242, 529], [46, 243, 627], [46, 244, 529], [46, 247, 404], [46, 249, 627], [46, 250, 64], [46, 251, 627], [46, 252, 627], [46, 253, 627], [46, 256, 64], [46, 260, 627], [46, 262, 64], [46, 264, 483], [46, 266, 627], [46, 267, 64], [46, 272, 529], [46, 273, 487], [46, 274, 487], [46, 275, 423], [46, 280, 627], [46, 283, 423], [46, 286, 423], [46, 290, 64], [46, 291, 529], [46, 293, 64], [46, 294, 64], [46, 297, 423], [46, 299, 627], [46, 352, 627], [46, 354, 64], [46, 355, 423], [46, 357, 529], [46, 362, 64], [46, 363, 627], [46, 394, 423], [46, 395, 627], [46, 396, 483], [46, 399, 64], [46, 405, 423], [46, 406, 423], [46, 409, 529], [46, 410, 423], [46, 411, 423], [46, 412, 423], [46, 413, 423], [46, 414, 423], [46, 416, 423], [46, 417, 529], [46, 418, 423], [46, 420, 423], [46, 421, 423], [46, 422, 423], [46, 428, 627], [46, 429, 627], [46, 430, 627], [46, 431, 627], [46, 432, 627], [46, 433, 627], [46, 434, 627], [46, 435, 627], [46, 436, 404], [46, 438, 423], [46, 439, 617], [46, 469, 64], [46, 473, 529], [46, 488, 487], [46, 489, 487], [46, 494, 627], [46, 507, 617], [46, 510, 487], [46, 511, 487], [46, 512, 423], [46, 514, 423], [46, 519, 529], [46, 530, 627], [46, 540, 483], [46, 542, 230], [46, 543, 230], [46, 544, 423], [46, 546, 404], [46, 547, 487], [46, 553, 64], [46, 555, 529], [46, 557, 423], [46, 559, 64], [46, 567, 487], [46, 574, 627], [46, 579, 487], [46, 580, 423], [46, 582, 627], [46, 585, 423], [46, 586, 64], [46, 588, 487], [46, 589, 487], [46, 592, 627], [46, 600, 627], [46, 601, 483], [46, 608, 483], [46, 612, 627], [46, 616, 483], [46, 620, 487], [46, 621, 627], [46, 622, 627], [46, 625, 627], [46, 626, 627], [46, 628, 627], [46, 631, 627], [46, 633, 483], [46, 635, 627], [46, 637, 487], [46, 638, 627], [46, 641, 627], [46, 643, 423], [46, 644, 529], [46, 648, 423], [46, 649, 627], [47, 60, 617], [47, 62, 627], [47, 68, 529], [47, 75, 487], [47, 90, 627], [47, 100, 64], [47, 101, 529], [47, 107, 64], [47, 109, 627], [47, 110, 64], [47, 118, 64], [47, 120, 64], [47, 123, 487], [47, 128, 627], [47, 129, 627], [47, 133, 529], [47, 138, 64], [47, 142, 529], [47, 147, 64], [47, 151, 64], [47, 154, 529], [47, 155, 587], [47, 156, 64], [47, 157, 529], [47, 158, 487], [47, 160, 64], [47, 161, 64], [47, 166, 64], [47, 168, 529], [47, 172, 529], [47, 175, 483], [47, 176, 529], [47, 180, 627], [47, 182, 64], [47, 185, 64], [47, 189, 483], [47, 192, 627], [47, 195, 64], [47, 198, 483], [47, 208, 483], [47, 210, 529], [47, 214, 529], [47, 215, 529], [47, 216, 627], [47, 224, 64], [47, 226, 64], [47, 229, 483], [47, 230, 617], [47, 231, 64], [47, 234, 627], [47, 235, 64], [47, 236, 64], [47, 238, 487], [47, 239, 627], [47, 242, 529], [47, 243, 627], [47, 244, 529], [47, 247, 404], [47, 249, 627], [47, 250, 64], [47, 251, 627], [47, 252, 627], [47, 253, 627], [47, 256, 64], [47, 260, 627], [47, 262, 64], [47, 264, 483], [47, 266, 627], [47, 267, 64], [47, 272, 529], [47, 273, 487], [47, 274, 487], [47, 275, 423], [47, 280, 627], [47, 283, 423], [47, 286, 423], [47, 290, 64], [47, 291, 529], [47, 293, 64], [47, 294, 64], [47, 297, 423], [47, 299, 627], [47, 352, 627], [47, 354, 64], [47, 355, 423], [47, 357, 529], [47, 362, 64], [47, 363, 627], [47, 394, 423], [47, 395, 627], [47, 396, 483], [47, 399, 64], [47, 405, 423], [47, 406, 423], [47, 409, 529], [47, 410, 423], [47, 411, 423], [47, 412, 423], [47, 413, 423], [47, 414, 423], [47, 416, 423], [47, 417, 529], [47, 418, 423], [47, 420, 423], [47, 421, 423], [47, 422, 423], [47, 428, 627], [47, 429, 627], [47, 430, 627], [47, 431, 627], [47, 432, 627], [47, 433, 627], [47, 434, 627], [47, 435, 627], [47, 436, 404], [47, 438, 423], [47, 439, 617], [47, 469, 64], [47, 473, 529], [47, 488, 487], [47, 489, 487], [47, 494, 627], [47, 507, 617], [47, 510, 487], [47, 511, 487], [47, 512, 423], [47, 514, 423], [47, 519, 529], [47, 530, 627], [47, 540, 483], [47, 542, 230], [47, 543, 230], [47, 544, 423], [47, 546, 404], [47, 547, 487], [47, 553, 64], [47, 555, 529], [47, 557, 423], [47, 559, 64], [47, 567, 487], [47, 574, 627], [47, 579, 487], [47, 580, 423], [47, 582, 627], [47, 585, 423], [47, 586, 64], [47, 588, 487], [47, 589, 487], [47, 592, 627], [47, 600, 627], [47, 601, 483], [47, 608, 483], [47, 612, 627], [47, 616, 483], [47, 620, 487], [47, 621, 627], [47, 622, 627], [47, 625, 627], [47, 626, 627], [47, 628, 627], [47, 631, 627], [47, 633, 483], [47, 635, 627], [47, 637, 487], [47, 638, 627], [47, 641, 627], [47, 643, 423], [47, 644, 529], [47, 648, 423], [47, 649, 627], [48, 103, 22], [48, 122, 31], [48, 138, 31], [48, 180, 594], [48, 200, 31], [48, 280, 641], [48, 282, 642], [48, 292, 450], [48, 296, 31], [48, 298, 31], [48, 504, 567], [48, 561, 31], [48, 603, 31], [49, 480, 533], [50, 100, 479], [50, 147, 479], [50, 156, 479], [50, 161, 479], [50, 172, 479], [50, 182, 479], [50, 185, 479], [50, 224, 479], [50, 362, 479], [50, 399, 479], [50, 469, 479], [50, 480, 533], [50, 586, 479], [50, 635, 479], [51, 95, 471], [51, 98, 471], [51, 275, 639], [52, 480, 533], [53, 480, 533], [54, 480, 533], [55, 480, 533], [56, 100, 479], [56, 147, 479], [56, 156, 479], [56, 161, 479], [56, 172, 479], [56, 182, 479], [56, 185, 479], [56, 224, 479], [56, 362, 479], [56, 399, 479], [56, 469, 479], [56, 480, 533], [56, 586, 479], [56, 635, 479], [58, 103, 22], [58, 122, 31], [58, 138, 31], [58, 180, 594], [58, 200, 31], [58, 280, 641], [58, 282, 642], [58, 292, 450], [58, 296, 31], [58, 298, 31], [58, 318, 310], [58, 504, 567], [58, 561, 31], [58, 603, 31], [59, 96, 564], [59, 97, 564], [59, 98, 564], [59, 99, 564], [59, 108, 564], [59, 122, 31], [59, 124, 508], [59, 132, 564], [59, 135, 564], [59, 138, 31], [59, 139, 564], [59, 146, 564], [59, 153, 564], [59, 154, 564], [59, 197, 564], [59, 200, 31], [59, 203, 564], [59, 215, 564], [59, 228, 564], [59, 241, 564], [59, 275, 508], [59, 280, 641], [59, 283, 508], [59, 286, 508], [59, 296, 31], [59, 297, 508], [59, 298, 31], [59, 351, 564], [59, 355, 508], [59, 359, 564], [59, 368, 564], [59, 388, 508], [59, 394, 508], [59, 405, 508], [59, 406, 508], [59, 408, 508], [59, 410, 508], [59, 411, 508], [59, 412, 508], [59, 413, 508], [59, 414, 508], [59, 416, 508], [59, 417, 508], [59, 418, 508], [59, 419, 508], [59, 420, 508], [59, 421, 508], [59, 422, 508], [59, 423, 508], [59, 438, 508], [59, 470, 564], [59, 512, 508], [59, 513, 508], [59, 514, 508], [59, 539, 564], [59, 544, 508], [59, 545, 564], [59, 548, 564], [59, 556, 564], [59, 557, 508], [59, 561, 31], [59, 580, 508], [59, 585, 508], [59, 596, 564], [59, 603, 31], [59, 643, 508], [59, 648, 508], [59, 719, 564], [60, 61, 617], [60, 65, 617], [60, 91, 617], [60, 113, 617], [60, 121, 617], [60, 155, 617], [60, 159, 617], [60, 163, 617], [60, 187, 617], [60, 188, 617], [60, 189, 617], [60, 201, 617], [60, 202, 617], [60, 212, 617], [60, 248, 617], [60, 252, 617], [60, 255, 617], [60, 275, 639], [60, 282, 617], [60, 384, 617], [60, 404, 617], [60, 481, 617], [60, 488, 440], [60, 492, 440], [60, 494, 440], [60, 496, 617], [60, 527, 617], [60, 528, 617], [60, 541, 617], [60, 587, 617], [60, 597, 617], [60, 598, 617], [60, 604, 617], [60, 607, 617], [60, 629, 617], [60, 642, 617], [61, 62, 627], [61, 68, 529], [61, 75, 487], [61, 90, 627], [61, 100, 64], [61, 101, 529], [61, 107, 64], [61, 109, 627], [61, 110, 64], [61, 118, 64], [61, 120, 64], [61, 123, 487], [61, 128, 627], [61, 129, 627], [61, 133, 529], [61, 138, 64], [61, 142, 529], [61, 144, 136], [61, 147, 64], [61, 151, 64], [61, 154, 529], [61, 155, 587], [61, 156, 64], [61, 157, 529], [61, 158, 487], [61, 160, 64], [61, 161, 64], [61, 166, 64], [61, 168, 529], [61, 172, 529], [61, 175, 483], [61, 176, 529], [61, 180, 627], [61, 182, 64], [61, 185, 64], [61, 189, 483], [61, 192, 627], [61, 195, 64], [61, 198, 483], [61, 208, 483], [61, 210, 529], [61, 214, 529], [61, 215, 529], [61, 216, 627], [61, 224, 64], [61, 226, 64], [61, 229, 483], [61, 230, 617], [61, 231, 64], [61, 234, 627], [61, 235, 64], [61, 236, 64], [61, 238, 487], [61, 239, 627], [61, 242, 529], [61, 243, 627], [61, 244, 529], [61, 247, 404], [61, 249, 627], [61, 250, 64], [61, 251, 627], [61, 252, 627], [61, 253, 627], [61, 256, 64], [61, 260, 627], [61, 262, 64], [61, 264, 483], [61, 266, 627], [61, 267, 64], [61, 272, 529], [61, 273, 487], [61, 274, 487], [61, 275, 423], [61, 280, 627], [61, 283, 423], [61, 286, 423], [61, 290, 64], [61, 291, 529], [61, 293, 64], [61, 294, 64], [61, 297, 423], [61, 299, 627], [61, 352, 627], [61, 354, 64], [61, 355, 423], [61, 357, 529], [61, 362, 64], [61, 363, 627], [61, 394, 423], [61, 395, 627], [61, 396, 483], [61, 399, 64], [61, 405, 423], [61, 406, 423], [61, 409, 529], [61, 410, 423], [61, 411, 423], [61, 412, 423], [61, 413, 423], [61, 414, 423], [61, 416, 423], [61, 417, 529], [61, 418, 423], [61, 420, 423], [61, 421, 423], [61, 422, 423], [61, 428, 627], [61, 429, 627], [61, 430, 627], [61, 431, 627], [61, 432, 627], [61, 433, 627], [61, 434, 627], [61, 435, 627], [61, 436, 404], [61, 438, 423], [61, 439, 617], [61, 469, 64], [61, 473, 529], [61, 488, 487], [61, 489, 487], [61, 494, 627], [61, 507, 617], [61, 510, 487], [61, 511, 487], [61, 512, 423], [61, 514, 423], [61, 519, 529], [61, 530, 627], [61, 540, 483], [61, 542, 230], [61, 543, 230], [61, 544, 423], [61, 546, 404], [61, 547, 487], [61, 553, 64], [61, 555, 529], [61, 557, 423], [61, 559, 64], [61, 567, 487], [61, 574, 627], [61, 579, 487], [61, 580, 423], [61, 582, 627], [61, 585, 423], [61, 586, 64], [61, 588, 487], [61, 589, 487], [61, 592, 627], [61, 600, 627], [61, 601, 483], [61, 608, 483], [61, 612, 627], [61, 616, 483], [61, 620, 487], [61, 621, 627], [61, 622, 627], [61, 625, 627], [61, 626, 627], [61, 628, 627], [61, 631, 627], [61, 633, 483], [61, 635, 627], [61, 637, 487], [61, 638, 627], [61, 641, 627], [61, 643, 423], [61, 644, 529], [61, 648, 423], [61, 649, 627], [62, 62, 672], [62, 63, 672], [62, 65, 627], [62, 68, 467], [62, 73, 386], [62, 74, 531], [62, 75, 638], [62, 81, 386], [62, 89, 520], [62, 91, 627], [62, 94, 386], [62, 97, 386], [62, 101, 467], [62, 109, 582], [62, 111, 582], [62, 113, 627], [62, 121, 627], [62, 122, 386], [62, 123, 638], [62, 130, 582], [62, 133, 467], [62, 134, 582], [62, 138, 386], [62, 142, 467], [62, 154, 467], [62, 157, 638], [62, 158, 638], [62, 165, 465], [62, 167, 531], [62, 168, 386], [62, 170, 582], [62, 172, 467], [62, 176, 467], [62, 177, 520], [62, 180, 638], [62, 188, 627], [62, 189, 627], [62, 192, 582], [62, 193, 520], [62, 198, 582], [62, 200, 386], [62, 201, 627], [62, 202, 627], [62, 208, 582], [62, 210, 467], [62, 214, 467], [62, 215, 467], [62, 229, 582], [62, 237, 531], [62, 238, 638], [62, 242, 467], [62, 244, 531], [62, 248, 627], [62, 255, 627], [62, 257, 531], [62, 260, 582], [62, 263, 531], [62, 264, 582], [62, 272, 467], [62, 273, 638], [62, 274, 638], [62, 276, 582], [62, 282, 627], [62, 291, 467], [62, 296, 386], [62, 298, 386], [62, 318, 63], [62, 325, 672], [62, 353, 386], [62, 357, 386], [62, 366, 531], [62, 390, 467], [62, 395, 582], [62, 396, 582], [62, 403, 627], [62, 407, 467], [62, 409, 386], [62, 417, 467], [62, 424, 386], [62, 425, 386], [62, 426, 531], [62, 429, 582], [62, 448, 386], [62, 449, 520], [62, 453, 531], [62, 454, 531], [62, 455, 531], [62, 456, 531], [62, 457, 531], [62, 473, 467], [62, 481, 627], [62, 486, 117], [62, 487, 627], [62, 488, 638], [62, 489, 638], [62, 492, 582], [62, 503, 520], [62, 505, 531], [62, 510, 638], [62, 511, 638], [62, 515, 531], [62, 516, 531], [62, 517, 531], [62, 518, 520], [62, 519, 467], [62, 527, 627], [62, 528, 627], [62, 540, 582], [62, 545, 386], [62, 547, 638], [62, 555, 386], [62, 558, 531], [62, 561, 386], [62, 567, 638], [62, 575, 627], [62, 579, 638], [62, 584, 582], [62, 588, 638], [62, 589, 638], [62, 591, 531], [62, 592, 582], [62, 593, 520], [62, 597, 627], [62, 598, 627], [62, 601, 582], [62, 603, 386], [62, 604, 627], [62, 608, 582], [62, 616, 582], [62, 620, 638], [62, 623, 531], [62, 629, 627], [62, 632, 531], [62, 633, 582], [62, 637, 638], [62, 642, 627], [62, 644, 467], [62, 652, 672], [62, 681, 672], [62, 682, 672], [62, 683, 672], [62, 684, 672], [62, 712, 386], [62, 714, 467], [63, 63, 672], [63, 68, 467], [63, 74, 531], [63, 101, 467], [63, 133, 467], [63, 142, 467], [63, 154, 467], [63, 157, 467], [63, 165, 465], [63, 167, 531], [63, 168, 467], [63, 172, 467], [63, 176, 467], [63, 210, 467], [63, 214, 467], [63, 215, 467], [63, 237, 531], [63, 242, 467], [63, 244, 531], [63, 257, 531], [63, 263, 531], [63, 272, 467], [63, 291, 467], [63, 325, 672], [63, 357, 467], [63, 366, 531], [63, 390, 467], [63, 407, 467], [63, 409, 467], [63, 417, 467], [63, 426, 531], [63, 453, 531], [63, 454, 531], [63, 455, 531], [63, 456, 531], [63, 457, 531], [63, 473, 467], [63, 505, 531], [63, 515, 531], [63, 516, 531], [63, 517, 531], [63, 519, 467], [63, 555, 467], [63, 558, 531], [63, 591, 531], [63, 623, 531], [63, 632, 531], [63, 644, 467], [63, 652, 672], [63, 681, 672], [63, 682, 672], [63, 683, 672], [63, 684, 672], [63, 714, 467], [64, 168, 72], [64, 683, 304], [65, 68, 529], [65, 75, 487], [65, 90, 627], [65, 100, 64], [65, 101, 529], [65, 107, 64], [65, 109, 627], [65, 110, 64], [65, 118, 64], [65, 120, 64], [65, 123, 487], [65, 128, 627], [65, 129, 627], [65, 133, 529], [65, 138, 64], [65, 142, 529], [65, 147, 64], [65, 151, 64], [65, 154, 529], [65, 155, 587], [65, 156, 64], [65, 157, 529], [65, 158, 487], [65, 160, 64], [65, 161, 64], [65, 166, 64], [65, 168, 529], [65, 172, 529], [65, 175, 483], [65, 176, 529], [65, 180, 627], [65, 182, 64], [65, 185, 64], [65, 189, 483], [65, 192, 627], [65, 195, 64], [65, 198, 483], [65, 208, 483], [65, 210, 529], [65, 214, 529], [65, 215, 529], [65, 216, 627], [65, 224, 64], [65, 226, 64], [65, 229, 483], [65, 230, 617], [65, 231, 64], [65, 234, 627], [65, 235, 64], [65, 236, 64], [65, 238, 487], [65, 239, 627], [65, 242, 529], [65, 243, 627], [65, 244, 529], [65, 247, 404], [65, 249, 627], [65, 250, 64], [65, 251, 627], [65, 252, 627], [65, 253, 627], [65, 256, 64], [65, 260, 627], [65, 262, 64], [65, 264, 483], [65, 266, 627], [65, 267, 64], [65, 272, 529], [65, 273, 487], [65, 274, 487], [65, 275, 423], [65, 280, 627], [65, 283, 423], [65, 286, 423], [65, 290, 64], [65, 291, 529], [65, 293, 64], [65, 294, 64], [65, 297, 423], [65, 299, 627], [65, 352, 627], [65, 354, 64], [65, 355, 423], [65, 357, 529], [65, 362, 64], [65, 363, 627], [65, 394, 423], [65, 395, 627], [65, 396, 483], [65, 399, 64], [65, 405, 423], [65, 406, 423], [65, 409, 529], [65, 410, 423], [65, 411, 423], [65, 412, 423], [65, 413, 423], [65, 414, 423], [65, 416, 423], [65, 417, 529], [65, 418, 423], [65, 420, 423], [65, 421, 423], [65, 422, 423], [65, 428, 627], [65, 429, 627], [65, 430, 627], [65, 431, 627], [65, 432, 627], [65, 433, 627], [65, 434, 627], [65, 435, 627], [65, 436, 404], [65, 438, 423], [65, 439, 617], [65, 469, 64], [65, 473, 529], [65, 488, 487], [65, 489, 487], [65, 494, 627], [65, 507, 617], [65, 510, 487], [65, 511, 487], [65, 512, 423], [65, 514, 423], [65, 519, 529], [65, 530, 627], [65, 540, 483], [65, 542, 230], [65, 543, 230], [65, 544, 423], [65, 546, 404], [65, 547, 487], [65, 553, 64], [65, 555, 529], [65, 557, 423], [65, 559, 64], [65, 567, 487], [65, 574, 627], [65, 579, 487], [65, 580, 423], [65, 582, 627], [65, 585, 423], [65, 586, 64], [65, 588, 487], [65, 589, 487], [65, 592, 627], [65, 600, 627], [65, 601, 483], [65, 608, 483], [65, 612, 627], [65, 616, 483], [65, 620, 487], [65, 621, 627], [65, 622, 627], [65, 625, 627], [65, 626, 627], [65, 628, 627], [65, 631, 627], [65, 633, 483], [65, 635, 627], [65, 637, 487], [65, 638, 627], [65, 641, 627], [65, 643, 423], [65, 644, 529], [65, 648, 423], [65, 649, 627], [66, 68, 473], [66, 81, 11], [66, 94, 11], [66, 97, 11], [66, 98, 132], [66, 101, 15], [66, 122, 11], [66, 133, 15], [66, 138, 11], [66, 142, 15], [66, 154, 15], [66, 157, 15], [66, 165, 33], [66, 168, 15], [66, 172, 15], [66, 176, 15], [66, 200, 11], [66, 210, 15], [66, 214, 15], [66, 215, 15], [66, 242, 15], [66, 244, 15], [66, 272, 15], [66, 291, 15], [66, 296, 11], [66, 298, 11], [66, 353, 11], [66, 357, 15], [66, 409, 473], [66, 417, 15], [66, 425, 11], [66, 448, 11], [66, 519, 15], [66, 545, 11], [66, 555, 15], [66, 561, 11], [66, 603, 11], [66, 644, 15], [68, 78, 473], [68, 91, 529], [68, 93, 473], [68, 100, 473], [68, 107, 473], [68, 110, 473], [68, 113, 529], [68, 117, 467], [68, 118, 473], [68, 120, 473], [68, 121, 529], [68, 125, 467], [68, 127, 473], [68, 138, 473], [68, 147, 473], [68, 151, 473], [68, 156, 473], [68, 160, 473], [68, 161, 473], [68, 165, 473], [68, 166, 473], [68, 172, 473], [68, 182, 473], [68, 185, 473], [68, 186, 467], [68, 188, 529], [68, 189, 529], [68, 195, 473], [68, 201, 529], [68, 202, 529], [68, 207, 467], [68, 214, 473], [68, 224, 473], [68, 225, 473], [68, 226, 473], [68, 231, 473], [68, 234, 473], [68, 235, 473], [68, 236, 473], [68, 239, 473], [68, 248, 529], [68, 250, 473], [68, 255, 529], [68, 256, 473], [68, 262, 473], [68, 266, 473], [68, 267, 473], [68, 272, 467], [68, 280, 473], [68, 282, 529], [68, 290, 473], [68, 293, 473], [68, 294, 473], [68, 299, 473], [68, 300, 467], [68, 352, 473], [68, 354, 473], [68, 362, 473], [68, 369, 473], [68, 376, 473], [68, 389, 473], [68, 399, 473], [68, 403, 529], [68, 434, 473], [68, 464, 467], [68, 465, 467], [68, 466, 467], [68, 468, 467], [68, 469, 473], [68, 481, 529], [68, 483, 529], [68, 487, 529], [68, 491, 467], [68, 502, 473], [68, 521, 467], [68, 522, 467], [68, 527, 529], [68, 528, 529], [68, 538, 467], [68, 552, 467], [68, 553, 473], [68, 554, 473], [68, 559, 473], [68, 575, 529], [68, 577, 467], [68, 581, 467], [68, 586, 473], [68, 595, 467], [68, 597, 529], [68, 598, 529], [68, 604, 529], [68, 621, 473], [68, 629, 529], [68, 635, 473], [68, 636, 467], [68, 641, 473], [68, 642, 529], [68, 649, 473], [69, 191, 613], [69, 211, 613], [69, 371, 613], [69, 425, 613], [69, 458, 613], [69, 459, 613], [69, 460, 613], [69, 461, 613], [69, 462, 613], [69, 463, 613], [69, 537, 613], [69, 610, 613], [70, 81, 73], [70, 94, 73], [70, 97, 73], [70, 101, 519], [70, 122, 448], [70, 133, 519], [70, 138, 448], [70, 142, 519], [70, 154, 519], [70, 157, 519], [70, 168, 448], [70, 172, 519], [70, 176, 519], [70, 191, 460], [70, 200, 448], [70, 210, 519], [70, 211, 460], [70, 214, 519], [70, 215, 519], [70, 242, 519], [70, 244, 519], [70, 272, 519], [70, 275, 639], [70, 291, 519], [70, 292, 647], [70, 296, 448], [70, 298, 448], [70, 353, 448], [70, 357, 73], [70, 417, 519], [70, 425, 73], [70, 448, 73], [70, 450, 647], [70, 459, 460], [70, 461, 460], [70, 463, 460], [70, 537, 460], [70, 545, 73], [70, 555, 73], [70, 561, 448], [70, 603, 448], [70, 610, 460], [70, 644, 519], [71, 81, 73], [71, 94, 73], [71, 97, 73], [71, 122, 448], [71, 138, 448], [71, 168, 448], [71, 191, 460], [71, 200, 448], [71, 211, 460], [71, 275, 639], [71, 292, 647], [71, 296, 448], [71, 298, 448], [71, 353, 448], [71, 357, 73], [71, 425, 73], [71, 448, 73], [71, 450, 647], [71, 459, 460], [71, 461, 460], [71, 463, 460], [71, 537, 460], [71, 545, 73], [71, 555, 73], [71, 561, 448], [71, 603, 448], [71, 610, 460], [72, 100, 479], [72, 147, 479], [72, 156, 479], [72, 161, 479], [72, 172, 479], [72, 182, 479], [72, 185, 479], [72, 224, 479], [72, 362, 479], [72, 399, 479], [72, 469, 479], [72, 480, 533], [72, 586, 479], [72, 635, 479], [73, 74, 426], [73, 75, 571], [73, 89, 443], [73, 96, 39], [73, 97, 39], [73, 98, 39], [73, 99, 39], [73, 108, 39], [73, 123, 571], [73, 124, 409], [73, 132, 39], [73, 135, 39], [73, 139, 39], [73, 146, 39], [73, 153, 39], [73, 154, 39], [73, 157, 571], [73, 158, 571], [73, 167, 426], [73, 177, 443], [73, 180, 571], [73, 191, 613], [73, 193, 443], [73, 197, 39], [73, 203, 39], [73, 211, 613], [73, 215, 39], [73, 228, 39], [73, 237, 426], [73, 238, 571], [73, 241, 39], [73, 244, 426], [73, 257, 426], [73, 263, 426], [73, 273, 571], [73, 274, 571], [73, 275, 409], [73, 283, 409], [73, 286, 409], [73, 297, 409], [73, 351, 39], [73, 355, 409], [73, 359, 39], [73, 366, 426], [73, 368, 39], [73, 371, 613], [73, 388, 409], [73, 394, 409], [73, 405, 409], [73, 406, 409], [73, 408, 409], [73, 410, 409], [73, 411, 409], [73, 412, 409], [73, 413, 409], [73, 414, 409], [73, 416, 409], [73, 417, 409], [73, 418, 409], [73, 419, 409], [73, 420, 409], [73, 421, 409], [73, 422, 409], [73, 423, 409], [73, 425, 613], [73, 438, 409], [73, 441, 409], [73, 449, 443], [73, 454, 426], [73, 455, 426], [73, 456, 426], [73, 457, 426], [73, 458, 613], [73, 459, 613], [73, 460, 613], [73, 461, 613], [73, 462, 613], [73, 463, 613], [73, 470, 39], [73, 488, 571], [73, 489, 571], [73, 503, 443], [73, 505, 426], [73, 508, 409], [73, 510, 571], [73, 511, 571], [73, 512, 409], [73, 513, 409], [73, 514, 409], [73, 515, 426], [73, 516, 426], [73, 517, 426], [73, 518, 443], [73, 520, 443], [73, 537, 613], [73, 539, 39], [73, 544, 409], [73, 545, 39], [73, 547, 571], [73, 548, 39], [73, 556, 39], [73, 557, 409], [73, 558, 426], [73, 567, 571], [73, 579, 571], [73, 580, 409], [73, 585, 409], [73, 588, 571], [73, 589, 571], [73, 591, 426], [73, 593, 443], [73, 594, 571], [73, 596, 39], [73, 610, 613], [73, 620, 571], [73, 623, 426], [73, 632, 426], [73, 637, 571], [73, 638, 571], [73, 643, 409], [73, 648, 409], [73, 719, 39], [74, 81, 426], [74, 89, 518], [74, 90, 531], [74, 94, 426], [74, 97, 426], [74, 109, 531], [74, 122, 426], [74, 128, 531], [74, 129, 531], [74, 138, 426], [74, 150, 72], [74, 168, 426], [74, 177, 518], [74, 180, 531], [74, 192, 531], [74, 193, 518], [74, 200, 426], [74, 216, 531], [74, 234, 531], [74, 239, 531], [74, 243, 531], [74, 249, 531], [74, 251, 531], [74, 252, 531], [74, 253, 531], [74, 260, 531], [74, 266, 531], [74, 280, 531], [74, 296, 426], [74, 298, 426], [74, 299, 531], [74, 352, 531], [74, 353, 426], [74, 357, 426], [74, 363, 531], [74, 395, 531], [74, 409, 426], [74, 424, 426], [74, 425, 426], [74, 428, 531], [74, 429, 531], [74, 430, 531], [74, 431, 531], [74, 432, 531], [74, 433, 531], [74, 434, 531], [74, 435, 531], [74, 448, 426], [74, 449, 518], [74, 494, 531], [74, 503, 518], [74, 530, 531], [74, 532, 531], [74, 545, 426], [74, 551, 531], [74, 555, 426], [74, 561, 426], [74, 574, 531], [74, 582, 531], [74, 592, 531], [74, 593, 518], [74, 594, 531], [74, 600, 531], [74, 603, 426], [74, 612, 531], [74, 618, 531], [74, 621, 531], [74, 622, 531], [74, 625, 531], [74, 626, 531], [74, 627, 531], [74, 628, 531], [74, 631, 531], [74, 635, 531], [74, 638, 531], [74, 641, 531], [74, 649, 531], [74, 712, 426], [75, 81, 571], [75, 91, 487], [75, 94, 571], [75, 96, 99], [75, 97, 99], [75, 98, 99], [75, 100, 511], [75, 107, 511], [75, 108, 228], [75, 109, 638], [75, 110, 511], [75, 113, 487], [75, 118, 511], [75, 120, 511], [75, 121, 487], [75, 122, 571], [75, 128, 638], [75, 129, 638], [75, 132, 99], [75, 135, 228], [75, 138, 511], [75, 139, 228], [75, 146, 228], [75, 147, 511], [75, 151, 511], [75, 153, 228], [75, 154, 228], [75, 156, 511], [75, 160, 511], [75, 161, 511], [75, 166, 511], [75, 168, 571], [75, 172, 511], [75, 180, 638], [75, 182, 511], [75, 185, 511], [75, 188, 487], [75, 189, 487], [75, 192, 638], [75, 195, 511], [75, 197, 228], [75, 200, 571], [75, 201, 487], [75, 202, 487], [75, 203, 228], [75, 214, 511], [75, 215, 99], [75, 216, 638], [75, 224, 511], [75, 226, 511], [75, 228, 99], [75, 231, 511], [75, 234, 638], [75, 235, 511], [75, 236, 511], [75, 239, 638], [75, 241, 99], [75, 243, 638], [75, 248, 487], [75, 249, 638], [75, 250, 511], [75, 251, 638], [75, 252, 638], [75, 253, 638], [75, 255, 487], [75, 256, 511], [75, 260, 638], [75, 262, 511], [75, 266, 638], [75, 267, 511], [75, 280, 638], [75, 282, 487], [75, 285, 620], [75, 290, 511], [75, 293, 511], [75, 294, 511], [75, 296, 571], [75, 298, 571], [75, 299, 638], [75, 351, 99], [75, 352, 638], [75, 353, 571], [75, 354, 511], [75, 357, 571], [75, 359, 99], [75, 362, 511], [75, 363, 638], [75, 368, 99], [75, 381, 620], [75, 383, 571], [75, 386, 571], [75, 395, 638], [75, 399, 511], [75, 403, 487], [75, 409, 571], [75, 424, 571], [75, 425, 571], [75, 426, 571], [75, 428, 638], [75, 429, 638], [75, 430, 638], [75, 431, 638], [75, 432, 638], [75, 433, 638], [75, 434, 638], [75, 435, 638], [75, 443, 571], [75, 448, 571], [75, 469, 511], [75, 470, 99], [75, 475, 620], [75, 481, 487], [75, 494, 638], [75, 502, 511], [75, 527, 487], [75, 528, 487], [75, 530, 638], [75, 536, 620], [75, 539, 99], [75, 545, 99], [75, 548, 228], [75, 553, 511], [75, 555, 571], [75, 556, 228], [75, 559, 511], [75, 561, 571], [75, 569, 620], [75, 574, 638], [75, 586, 511], [75, 590, 620], [75, 592, 638], [75, 596, 99], [75, 597, 487], [75, 598, 487], [75, 600, 638], [75, 603, 571], [75, 604, 487], [75, 612, 638], [75, 621, 638], [75, 622, 638], [75, 625, 638], [75, 626, 638], [75, 628, 638], [75, 629, 487], [75, 631, 638], [75, 635, 638], [75, 641, 638], [75, 642, 487], [75, 649, 638], [75, 712, 571], [76, 95, 471], [76, 98, 471], [76, 275, 639], [77, 95, 471], [77, 98, 471], [77, 275, 639], [78, 81, 11], [78, 94, 11], [78, 97, 11], [78, 101, 15], [78, 122, 11], [78, 133, 15], [78, 138, 11], [78, 142, 15], [78, 154, 15], [78, 157, 15], [78, 165, 33], [78, 168, 15], [78, 172, 15], [78, 176, 15], [78, 200, 11], [78, 210, 15], [78, 214, 15], [78, 215, 15], [78, 242, 15], [78, 244, 15], [78, 272, 15], [78, 291, 15], [78, 296, 11], [78, 298, 11], [78, 353, 11], [78, 357, 15], [78, 409, 473], [78, 417, 15], [78, 425, 11], [78, 448, 11], [78, 519, 15], [78, 545, 11], [78, 555, 15], [78, 561, 11], [78, 603, 11], [78, 644, 15], [80, 124, 508], [80, 275, 508], [80, 283, 508], [80, 286, 508], [80, 297, 508], [80, 355, 508], [80, 388, 508], [80, 394, 508], [80, 405, 508], [80, 406, 508], [80, 408, 508], [80, 410, 508], [80, 411, 508], [80, 412, 508], [80, 413, 508], [80, 414, 508], [80, 416, 508], [80, 417, 508], [80, 418, 508], [80, 419, 508], [80, 420, 508], [80, 421, 508], [80, 422, 508], [80, 423, 508], [80, 438, 508], [80, 512, 508], [80, 513, 508], [80, 514, 508], [80, 544, 508], [80, 557, 508], [80, 580, 508], [80, 585, 508], [80, 643, 508], [80, 648, 508], [81, 89, 73], [81, 93, 11], [81, 96, 545], [81, 97, 545], [81, 98, 545], [81, 99, 39], [81, 100, 11], [81, 107, 11], [81, 108, 545], [81, 110, 11], [81, 118, 11], [81, 120, 11], [81, 123, 571], [81, 124, 508], [81, 127, 11], [81, 131, 73], [81, 132, 545], [81, 135, 545], [81, 138, 11], [81, 139, 545], [81, 140, 73], [81, 146, 545], [81, 147, 11], [81, 150, 73], [81, 151, 11], [81, 152, 73], [81, 153, 545], [81, 154, 545], [81, 156, 11], [81, 157, 571], [81, 158, 571], [81, 160, 11], [81, 161, 11], [81, 165, 11], [81, 166, 11], [81, 167, 426], [81, 172, 11], [81, 177, 73], [81, 180, 571], [81, 182, 11], [81, 185, 11], [81, 191, 613], [81, 193, 73], [81, 195, 11], [81, 196, 73], [81, 197, 545], [81, 199, 73], [81, 203, 545], [81, 205, 73], [81, 206, 73], [81, 211, 613], [81, 214, 11], [81, 215, 545], [81, 224, 11], [81, 225, 11], [81, 226, 11], [81, 227, 73], [81, 228, 545], [81, 231, 11], [81, 234, 11], [81, 235, 11], [81, 236, 11], [81, 237, 426], [81, 238, 571], [81, 239, 11], [81, 241, 545], [81, 243, 73], [81, 244, 426], [81, 249, 73], [81, 250, 11], [81, 256, 11], [81, 257, 426], [81, 258, 73], [81, 262, 11], [81, 263, 426], [81, 265, 73], [81, 266, 11], [81, 267, 11], [81, 270, 73], [81, 273, 571], [81, 274, 571], [81, 275, 508], [81, 280, 11], [81, 283, 508], [81, 286, 508], [81, 289, 73], [81, 290, 11], [81, 292, 73], [81, 293, 11], [81, 294, 11], [81, 297, 508], [81, 299, 11], [81, 351, 545], [81, 352, 11], [81, 354, 11], [81, 355, 508], [81, 359, 545], [81, 361, 73], [81, 362, 11], [81, 366, 426], [81, 368, 545], [81, 369, 11], [81, 371, 613], [81, 388, 508], [81, 393, 73], [81, 394, 508], [81, 398, 73], [81, 399, 11], [81, 405, 508], [81, 406, 508], [81, 408, 508], [81, 410, 508], [81, 411, 508], [81, 412, 508], [81, 413, 508], [81, 414, 508], [81, 416, 508], [81, 417, 508], [81, 418, 508], [81, 419, 508], [81, 420, 508], [81, 421, 508], [81, 422, 508], [81, 423, 508], [81, 425, 613], [81, 430, 73], [81, 431, 73], [81, 432, 73], [81, 435, 73], [81, 438, 508], [81, 441, 409], [81, 444, 73], [81, 445, 73], [81, 446, 73], [81, 449, 73], [81, 450, 73], [81, 451, 73], [81, 452, 73], [81, 454, 426], [81, 455, 426], [81, 456, 426], [81, 457, 426], [81, 458, 613], [81, 459, 613], [81, 460, 613], [81, 461, 613], [81, 462, 613], [81, 463, 613], [81, 469, 11], [81, 470, 545], [81, 474, 73], [81, 484, 73], [81, 488, 571], [81, 489, 571], [81, 497, 73], [81, 502, 11], [81, 503, 73], [81, 505, 426], [81, 508, 409], [81, 510, 571], [81, 511, 571], [81, 512, 508], [81, 513, 508], [81, 514, 508], [81, 515, 426], [81, 516, 426], [81, 517, 426], [81, 518, 73], [81, 519, 73], [81, 520, 443], [81, 524, 73], [81, 537, 613], [81, 539, 545], [81, 544, 508], [81, 545, 39], [81, 547, 571], [81, 548, 545], [81, 549, 73], [81, 550, 73], [81, 553, 11], [81, 554, 11], [81, 556, 545], [81, 557, 508], [81, 558, 426], [81, 559, 11], [81, 567, 571], [81, 579, 571], [81, 580, 508], [81, 583, 73], [81, 585, 508], [81, 586, 11], [81, 588, 571], [81, 589, 571], [81, 591, 426], [81, 593, 73], [81, 594, 571], [81, 596, 545], [81, 599, 73], [81, 602, 73], [81, 605, 73], [81, 606, 73], [81, 610, 613], [81, 615, 73], [81, 620, 571], [81, 621, 11], [81, 623, 426], [81, 624, 73], [81, 625, 73], [81, 632, 426], [81, 634, 73], [81, 635, 11], [81, 637, 571], [81, 638, 571], [81, 641, 11], [81, 643, 508], [81, 646, 73], [81, 647, 73], [81, 648, 508], [81, 649, 11], [81, 719, 39], [82, 191, 613], [82, 211, 613], [82, 371, 613], [82, 425, 613], [82, 458, 613], [82, 459, 613], [82, 460, 613], [82, 461, 613], [82, 462, 613], [82, 463, 613], [82, 537, 613], [82, 610, 613], [82, 712, 713], [83, 103, 22], [83, 122, 10], [83, 138, 10], [83, 180, 594], [83, 200, 10], [83, 264, 551], [83, 280, 641], [83, 282, 642], [83, 292, 450], [83, 296, 10], [83, 298, 10], [83, 350, 668], [83, 395, 551], [83, 433, 551], [83, 504, 567], [83, 532, 551], [83, 561, 10], [83, 603, 10], [84, 103, 22], [84, 122, 31], [84, 138, 31], [84, 180, 594], [84, 200, 31], [84, 296, 31], [84, 298, 31], [84, 561, 31], [84, 603, 31], [85, 103, 22], [86, 103, 22], [86, 180, 594], [87, 103, 22], [87, 180, 594], [88, 103, 22], [88, 122, 31], [88, 138, 31], [88, 180, 594], [88, 200, 31], [88, 280, 641], [88, 292, 450], [88, 296, 31], [88, 298, 31], [88, 316, 658], [88, 325, 658], [88, 504, 567], [88, 561, 31], [88, 603, 31], [89, 94, 73], [89, 97, 73], [89, 101, 593], [89, 104, 449], [89, 114, 449], [89, 117, 520], [89, 122, 448], [89, 125, 520], [89, 128, 449], [89, 129, 449], [89, 133, 593], [89, 138, 448], [89, 142, 449], [89, 143, 449], [89, 144, 449], [89, 145, 449], [89, 154, 593], [89, 157, 593], [89, 167, 518], [89, 168, 448], [89, 172, 593], [89, 174, 449], [89, 176, 593], [89, 179, 449], [89, 183, 449], [89, 184, 449], [89, 186, 520], [89, 190, 449], [89, 191, 460], [89, 200, 448], [89, 207, 520], [89, 210, 593], [89, 211, 460], [89, 213, 449], [89, 214, 593], [89, 215, 593], [89, 216, 449], [89, 220, 449], [89, 237, 518], [89, 242, 593], [89, 244, 518], [89, 253, 449], [89, 257, 518], [89, 259, 449], [89, 263, 518], [89, 268, 449], [89, 272, 520], [89, 275, 639], [89, 284, 449], [89, 291, 593], [89, 292, 647], [89, 296, 448], [89, 298, 448], [89, 300, 520], [89, 353, 448], [89, 357, 73], [89, 366, 518], [89, 387, 449], [89, 409, 443], [89, 417, 593], [89, 424, 443], [89, 425, 73], [89, 428, 449], [89, 448, 73], [89, 450, 647], [89, 455, 518], [89, 456, 518], [89, 457, 518], [89, 459, 460], [89, 461, 460], [89, 463, 460], [89, 464, 520], [89, 466, 520], [89, 468, 520], [89, 486, 449], [89, 491, 520], [89, 505, 518], [89, 515, 518], [89, 516, 518], [89, 517, 518], [89, 530, 449], [89, 537, 460], [89, 538, 520], [89, 545, 73], [89, 552, 520], [89, 555, 73], [89, 558, 518], [89, 561, 448], [89, 574, 449], [89, 577, 520], [89, 581, 520], [89, 591, 518], [89, 595, 520], [89, 603, 448], [89, 610, 460], [89, 612, 449], [89, 623, 518], [89, 628, 449], [89, 636, 520], [89, 644, 593], [89, 712, 443], [90, 91, 627], [90, 113, 627], [90, 121, 627], [90, 130, 136], [90, 167, 531], [90, 188, 627], [90, 189, 627], [90, 201, 627], [90, 202, 627], [90, 237, 531], [90, 244, 531], [90, 248, 627], [90, 255, 627], [90, 257, 531], [90, 263, 531], [90, 282, 627], [90, 366, 531], [90, 403, 627], [90, 426, 531], [90, 453, 531], [90, 454, 531], [90, 455, 531], [90, 456, 531], [90, 457, 531], [90, 481, 627], [90, 487, 627], [90, 505, 531], [90, 515, 531], [90, 516, 531], [90, 517, 531], [90, 527, 627], [90, 528, 627], [90, 558, 531], [90, 575, 627], [90, 591, 531], [90, 597, 627], [90, 598, 627], [90, 604, 627], [90, 623, 531], [90, 629, 627], [90, 632, 531], [90, 642, 627], [91, 101, 529], [91, 109, 627], [91, 123, 487], [91, 128, 627], [91, 129, 627], [91, 133, 529], [91, 142, 529], [91, 154, 529], [91, 157, 529], [91, 158, 487], [91, 168, 529], [91, 172, 529], [91, 175, 483], [91, 176, 529], [91, 180, 627], [91, 189, 483], [91, 192, 627], [91, 198, 483], [91, 208, 483], [91, 210, 529], [91, 214, 529], [91, 215, 529], [91, 216, 627], [91, 229, 483], [91, 230, 617], [91, 234, 627], [91, 238, 487], [91, 239, 627], [91, 242, 529], [91, 243, 627], [91, 244, 529], [91, 247, 404], [91, 249, 627], [91, 251, 627], [91, 252, 627], [91, 253, 627], [91, 260, 627], [91, 264, 483], [91, 266, 627], [91, 272, 529], [91, 273, 487], [91, 274, 487], [91, 275, 423], [91, 280, 627], [91, 283, 423], [91, 286, 423], [91, 291, 529], [91, 297, 423], [91, 299, 627], [91, 352, 627], [91, 355, 423], [91, 357, 529], [91, 363, 627], [91, 394, 423], [91, 395, 627], [91, 396, 483], [91, 405, 423], [91, 406, 423], [91, 409, 529], [91, 410, 423], [91, 411, 423], [91, 412, 423], [91, 413, 423], [91, 414, 423], [91, 416, 423], [91, 417, 529], [91, 418, 423], [91, 420, 423], [91, 421, 423], [91, 422, 423], [91, 428, 627], [91, 429, 627], [91, 430, 627], [91, 431, 627], [91, 432, 627], [91, 433, 627], [91, 434, 627], [91, 435, 627], [91, 436, 404], [91, 438, 423], [91, 439, 617], [91, 473, 529], [91, 488, 487], [91, 489, 487], [91, 494, 627], [91, 507, 617], [91, 510, 487], [91, 511, 487], [91, 512, 423], [91, 514, 423], [91, 519, 529], [91, 530, 627], [91, 540, 483], [91, 542, 230], [91, 543, 230], [91, 544, 423], [91, 546, 404], [91, 547, 487], [91, 555, 529], [91, 557, 423], [91, 567, 487], [91, 574, 627], [91, 579, 487], [91, 580, 423], [91, 582, 627], [91, 585, 423], [91, 588, 487], [91, 589, 487], [91, 592, 627], [91, 600, 627], [91, 601, 483], [91, 608, 483], [91, 612, 627], [91, 616, 483], [91, 620, 487], [91, 621, 627], [91, 622, 627], [91, 625, 627], [91, 626, 627], [91, 628, 627], [91, 631, 627], [91, 633, 483], [91, 635, 627], [91, 637, 487], [91, 638, 627], [91, 641, 627], [91, 643, 423], [91, 644, 529], [91, 648, 423], [91, 649, 627], [93, 94, 11], [93, 97, 11], [93, 101, 15], [93, 122, 11], [93, 133, 15], [93, 138, 11], [93, 142, 15], [93, 154, 15], [93, 157, 15], [93, 165, 33], [93, 168, 15], [93, 172, 15], [93, 176, 15], [93, 200, 11], [93, 210, 15], [93, 214, 15], [93, 215, 15], [93, 242, 15], [93, 244, 15], [93, 272, 15], [93, 291, 15], [93, 296, 11], [93, 298, 11], [93, 353, 11], [93, 357, 15], [93, 409, 473], [93, 417, 15], [93, 425, 11], [93, 448, 11], [93, 519, 15], [93, 545, 11], [93, 555, 15], [93, 561, 11], [93, 603, 11], [93, 644, 15], [93, 653, 96], [94, 96, 545], [94, 97, 545], [94, 98, 545], [94, 99, 39], [94, 100, 11], [94, 107, 11], [94, 108, 545], [94, 110, 11], [94, 118, 11], [94, 120, 11], [94, 123, 571], [94, 124, 409], [94, 127, 11], [94, 131, 73], [94, 132, 545], [94, 135, 545], [94, 138, 11], [94, 139, 545], [94, 140, 73], [94, 146, 545], [94, 147, 11], [94, 150, 73], [94, 151, 11], [94, 152, 73], [94, 153, 545], [94, 154, 545], [94, 156, 11], [94, 157, 571], [94, 158, 571], [94, 160, 11], [94, 161, 11], [94, 165, 11], [94, 166, 11], [94, 167, 426], [94, 172, 11], [94, 177, 73], [94, 180, 571], [94, 182, 11], [94, 185, 11], [94, 191, 613], [94, 193, 73], [94, 195, 11], [94, 196, 73], [94, 197, 545], [94, 199, 73], [94, 203, 545], [94, 205, 73], [94, 206, 73], [94, 211, 613], [94, 214, 11], [94, 215, 545], [94, 224, 11], [94, 225, 11], [94, 226, 11], [94, 227, 73], [94, 228, 545], [94, 231, 11], [94, 234, 11], [94, 235, 11], [94, 236, 11], [94, 237, 426], [94, 238, 571], [94, 239, 11], [94, 241, 545], [94, 243, 73], [94, 244, 426], [94, 249, 73], [94, 250, 11], [94, 256, 11], [94, 257, 426], [94, 258, 73], [94, 262, 11], [94, 263, 426], [94, 265, 73], [94, 266, 11], [94, 267, 11], [94, 270, 73], [94, 273, 571], [94, 274, 571], [94, 275, 409], [94, 280, 11], [94, 283, 409], [94, 286, 409], [94, 289, 73], [94, 290, 11], [94, 292, 73], [94, 293, 11], [94, 294, 11], [94, 297, 409], [94, 299, 11], [94, 329, 97], [94, 351, 545], [94, 352, 11], [94, 354, 11], [94, 355, 409], [94, 359, 545], [94, 361, 73], [94, 362, 11], [94, 366, 426], [94, 368, 545], [94, 369, 11], [94, 371, 613], [94, 388, 409], [94, 393, 73], [94, 394, 409], [94, 398, 73], [94, 399, 11], [94, 405, 409], [94, 406, 409], [94, 408, 409], [94, 410, 409], [94, 411, 409], [94, 412, 409], [94, 413, 409], [94, 414, 409], [94, 416, 409], [94, 417, 409], [94, 418, 409], [94, 419, 409], [94, 420, 409], [94, 421, 409], [94, 422, 409], [94, 423, 409], [94, 425, 613], [94, 430, 73], [94, 431, 73], [94, 432, 73], [94, 435, 73], [94, 438, 409], [94, 441, 409], [94, 444, 73], [94, 445, 73], [94, 446, 73], [94, 449, 73], [94, 450, 73], [94, 451, 73], [94, 452, 73], [94, 454, 426], [94, 455, 426], [94, 456, 426], [94, 457, 426], [94, 458, 613], [94, 459, 613], [94, 460, 613], [94, 461, 613], [94, 462, 613], [94, 463, 613], [94, 469, 11], [94, 470, 545], [94, 474, 73], [94, 484, 73], [94, 488, 571], [94, 489, 571], [94, 497, 73], [94, 502, 11], [94, 503, 73], [94, 505, 426], [94, 508, 409], [94, 510, 571], [94, 511, 571], [94, 512, 409], [94, 513, 409], [94, 514, 409], [94, 515, 426], [94, 516, 426], [94, 517, 426], [94, 518, 73], [94, 519, 73], [94, 520, 443], [94, 524, 73], [94, 537, 613], [94, 539, 545], [94, 544, 409], [94, 545, 39], [94, 547, 571], [94, 548, 545], [94, 549, 73], [94, 550, 73], [94, 553, 11], [94, 554, 11], [94, 556, 545], [94, 557, 409], [94, 558, 426], [94, 559, 11], [94, 567, 571], [94, 579, 571], [94, 580, 409], [94, 583, 73], [94, 585, 409], [94, 586, 11], [94, 588, 571], [94, 589, 571], [94, 591, 426], [94, 593, 73], [94, 594, 571], [94, 596, 545], [94, 599, 73], [94, 602, 73], [94, 605, 73], [94, 606, 73], [94, 610, 613], [94, 615, 73], [94, 620, 571], [94, 621, 11], [94, 623, 426], [94, 624, 73], [94, 625, 73], [94, 632, 426], [94, 634, 73], [94, 635, 11], [94, 637, 571], [94, 638, 571], [94, 641, 11], [94, 643, 409], [94, 646, 73], [94, 647, 73], [94, 648, 409], [94, 649, 11], [94, 719, 39], [95, 103, 22], [95, 180, 594], [95, 285, 471], [95, 345, 98], [95, 381, 471], [95, 400, 471], [95, 475, 471], [95, 536, 471], [95, 566, 471], [95, 569, 471], [95, 590, 471], [95, 630, 471], [96, 97, 545], [96, 122, 97], [96, 123, 99], [96, 138, 97], [96, 157, 99], [96, 158, 99], [96, 168, 97], [96, 180, 99], [96, 200, 97], [96, 231, 136], [96, 238, 99], [96, 273, 99], [96, 274, 99], [96, 296, 97], [96, 298, 97], [96, 353, 97], [96, 357, 545], [96, 409, 39], [96, 424, 39], [96, 425, 545], [96, 448, 545], [96, 488, 99], [96, 489, 99], [96, 510, 99], [96, 511, 99], [96, 545, 39], [96, 547, 99], [96, 555, 39], [96, 561, 97], [96, 567, 99], [96, 579, 99], [96, 588, 99], [96, 589, 99], [96, 603, 97], [96, 620, 99], [96, 637, 99], [96, 656, 302], [96, 712, 39], [97, 97, 545], [97, 98, 545], [97, 99, 39], [97, 100, 11], [97, 107, 11], [97, 108, 545], [97, 110, 11], [97, 118, 11], [97, 120, 11], [97, 122, 545], [97, 123, 99], [97, 124, 409], [97, 127, 11], [97, 131, 73], [97, 132, 545], [97, 135, 545], [97, 138, 545], [97, 139, 545], [97, 140, 73], [97, 146, 545], [97, 147, 11], [97, 150, 73], [97, 151, 11], [97, 152, 73], [97, 153, 545], [97, 154, 545], [97, 156, 11], [97, 157, 99], [97, 158, 99], [97, 160, 11], [97, 161, 11], [97, 165, 11], [97, 166, 11], [97, 167, 426], [97, 168, 545], [97, 172, 11], [97, 177, 73], [97, 180, 99], [97, 182, 11], [97, 185, 11], [97, 191, 613], [97, 193, 73], [97, 195, 11], [97, 196, 73], [97, 197, 545], [97, 199, 73], [97, 200, 545], [97, 203, 545], [97, 205, 73], [97, 206, 73], [97, 211, 613], [97, 214, 11], [97, 215, 545], [97, 224, 11], [97, 225, 11], [97, 226, 11], [97, 227, 73], [97, 228, 545], [97, 231, 11], [97, 234, 11], [97, 235, 11], [97, 236, 11], [97, 237, 426], [97, 238, 99], [97, 239, 11], [97, 241, 545], [97, 243, 73], [97, 244, 426], [97, 249, 73], [97, 250, 11], [97, 256, 11], [97, 257, 426], [97, 258, 73], [97, 262, 11], [97, 263, 426], [97, 265, 73], [97, 266, 11], [97, 267, 11], [97, 270, 73], [97, 273, 99], [97, 274, 99], [97, 275, 409], [97, 280, 11], [97, 283, 409], [97, 286, 409], [97, 289, 73], [97, 290, 11], [97, 292, 73], [97, 293, 11], [97, 294, 11], [97, 296, 545], [97, 297, 409], [97, 298, 545], [97, 299, 11], [97, 351, 545], [97, 352, 11], [97, 353, 545], [97, 354, 11], [97, 355, 409], [97, 357, 545], [97, 359, 545], [97, 361, 73], [97, 362, 11], [97, 366, 426], [97, 368, 545], [97, 369, 11], [97, 371, 613], [97, 388, 409], [97, 393, 73], [97, 394, 409], [97, 398, 73], [97, 399, 11], [97, 405, 409], [97, 406, 409], [97, 408, 409], [97, 409, 39], [97, 410, 409], [97, 411, 409], [97, 412, 409], [97, 413, 409], [97, 414, 409], [97, 416, 409], [97, 417, 409], [97, 418, 409], [97, 419, 409], [97, 420, 409], [97, 421, 409], [97, 422, 409], [97, 423, 409], [97, 424, 39], [97, 425, 545], [97, 430, 73], [97, 431, 73], [97, 432, 73], [97, 435, 73], [97, 438, 409], [97, 441, 409], [97, 444, 73], [97, 445, 73], [97, 446, 73], [97, 448, 545], [97, 449, 73], [97, 450, 73], [97, 451, 73], [97, 452, 73], [97, 454, 426], [97, 455, 426], [97, 456, 426], [97, 457, 426], [97, 458, 613], [97, 459, 613], [97, 460, 613], [97, 461, 613], [97, 462, 613], [97, 463, 613], [97, 469, 11], [97, 470, 545], [97, 474, 73], [97, 484, 73], [97, 488, 99], [97, 489, 99], [97, 497, 73], [97, 502, 11], [97, 503, 73], [97, 505, 426], [97, 508, 409], [97, 510, 99], [97, 511, 99], [97, 512, 409], [97, 513, 409], [97, 514, 409], [97, 515, 426], [97, 516, 426], [97, 517, 426], [97, 518, 73], [97, 519, 73], [97, 520, 443], [97, 524, 73], [97, 537, 613], [97, 539, 545], [97, 544, 409], [97, 545, 39], [97, 547, 99], [97, 548, 545], [97, 549, 73], [97, 550, 73], [97, 553, 11], [97, 554, 11], [97, 555, 39], [97, 556, 545], [97, 557, 409], [97, 558, 426], [97, 559, 11], [97, 561, 545], [97, 567, 99], [97, 579, 99], [97, 580, 409], [97, 583, 73], [97, 585, 409], [97, 586, 11], [97, 588, 99], [97, 589, 99], [97, 591, 426], [97, 593, 73], [97, 594, 571], [97, 596, 545], [97, 599, 73], [97, 602, 73], [97, 603, 545], [97, 605, 73], [97, 606, 73], [97, 610, 613], [97, 615, 73], [97, 620, 99], [97, 621, 11], [97, 623, 426], [97, 624, 73], [97, 625, 73], [97, 632, 426], [97, 634, 73], [97, 635, 11], [97, 637, 99], [97, 638, 571], [97, 641, 11], [97, 643, 409], [97, 646, 73], [97, 647, 73], [97, 648, 409], [97, 649, 11], [97, 712, 39], [97, 719, 39], [98, 100, 96], [98, 107, 96], [98, 108, 36], [98, 110, 96], [98, 118, 96], [98, 120, 96], [98, 122, 97], [98, 123, 99], [98, 138, 97], [98, 147, 96], [98, 151, 96], [98, 156, 96], [98, 157, 99], [98, 158, 99], [98, 160, 96], [98, 161, 96], [98, 165, 96], [98, 166, 96], [98, 168, 97], [98, 172, 96], [98, 180, 99], [98, 182, 96], [98, 185, 96], [98, 195, 96], [98, 200, 97], [98, 214, 96], [98, 224, 96], [98, 225, 96], [98, 226, 96], [98, 231, 96], [98, 235, 96], [98, 236, 96], [98, 238, 99], [98, 239, 96], [98, 250, 96], [98, 256, 96], [98, 262, 96], [98, 266, 96], [98, 267, 96], [98, 273, 99], [98, 274, 99], [98, 280, 96], [98, 285, 471], [98, 290, 96], [98, 293, 96], [98, 294, 96], [98, 296, 97], [98, 298, 97], [98, 299, 96], [98, 352, 96], [98, 353, 97], [98, 354, 96], [98, 357, 545], [98, 362, 96], [98, 381, 471], [98, 399, 96], [98, 400, 471], [98, 409, 39], [98, 424, 39], [98, 425, 545], [98, 448, 545], [98, 469, 96], [98, 475, 471], [98, 488, 99], [98, 489, 99], [98, 502, 96], [98, 510, 99], [98, 511, 99], [98, 536, 471], [98, 545, 39], [98, 547, 99], [98, 553, 96], [98, 555, 39], [98, 559, 96], [98, 561, 97], [98, 566, 471], [98, 567, 99], [98, 569, 471], [98, 579, 99], [98, 586, 96], [98, 588, 99], [98, 589, 99], [98, 590, 471], [98, 603, 97], [98, 620, 99], [98, 630, 471], [98, 635, 96], [98, 637, 99], [98, 641, 96], [98, 649, 96], [98, 712, 39], [99, 122, 39], [99, 138, 39], [99, 168, 39], [99, 200, 39], [99, 296, 39], [99, 298, 39], [99, 353, 39], [99, 357, 39], [99, 409, 39], [99, 424, 39], [99, 425, 39], [99, 448, 39], [99, 545, 39], [99, 555, 39], [99, 561, 39], [99, 603, 39], [99, 712, 39], [100, 101, 133], [100, 108, 30], [100, 113, 64], [100, 121, 64], [100, 122, 138], [100, 123, 511], [100, 132, 96], [100, 133, 15], [100, 135, 30], [100, 138, 294], [100, 139, 30], [100, 141, 479], [100, 142, 133], [100, 146, 30], [100, 153, 30], [100, 154, 30], [100, 157, 133], [100, 158, 511], [100, 165, 33], [100, 167, 456], [100, 168, 15], [100, 172, 133], [100, 176, 133], [100, 180, 511], [100, 188, 64], [100, 189, 64], [100, 197, 30], [100, 200, 138], [100, 201, 64], [100, 202, 64], [100, 203, 30], [100, 209, 479], [100, 210, 133], [100, 214, 133], [100, 215, 30], [100, 221, 479], [100, 228, 30], [100, 237, 456], [100, 238, 511], [100, 241, 96], [100, 242, 133], [100, 244, 133], [100, 247, 546], [100, 248, 64], [100, 251, 546], [100, 255, 64], [100, 257, 456], [100, 263, 456], [100, 264, 41], [100, 272, 15], [100, 273, 511], [100, 274, 511], [100, 278, 479], [100, 282, 64], [100, 283, 413], [100, 291, 15], [100, 296, 138], [100, 297, 413], [100, 298, 138], [100, 351, 96], [100, 353, 11], [100, 357, 15], [100, 359, 30], [100, 366, 456], [100, 394, 413], [100, 395, 41], [100, 397, 479], [100, 405, 413], [100, 406, 413], [100, 409, 473], [100, 410, 413], [100, 411, 413], [100, 412, 413], [100, 414, 413], [100, 416, 413], [100, 417, 133], [100, 418, 413], [100, 420, 413], [100, 421, 413], [100, 422, 413], [100, 425, 11], [100, 436, 546], [100, 448, 11], [100, 455, 456], [100, 457, 456], [100, 470, 96], [100, 476, 479], [100, 481, 64], [100, 485, 479], [100, 488, 511], [100, 489, 511], [100, 499, 479], [100, 501, 479], [100, 505, 456], [100, 506, 479], [100, 510, 511], [100, 512, 413], [100, 514, 413], [100, 515, 456], [100, 516, 456], [100, 519, 15], [100, 527, 64], [100, 539, 30], [100, 544, 413], [100, 545, 11], [100, 547, 511], [100, 548, 30], [100, 555, 15], [100, 556, 30], [100, 557, 413], [100, 558, 456], [100, 561, 502], [100, 562, 479], [100, 567, 511], [100, 579, 511], [100, 580, 413], [100, 585, 413], [100, 588, 511], [100, 589, 511], [100, 591, 456], [100, 598, 64], [100, 603, 294], [100, 604, 64], [100, 609, 479], [100, 620, 511], [100, 623, 456], [100, 629, 64], [100, 642, 64], [100, 643, 413], [100, 644, 133], [101, 107, 133], [101, 108, 215], [101, 110, 15], [101, 113, 529], [101, 117, 467], [101, 118, 133], [101, 120, 15], [101, 121, 529], [101, 125, 467], [101, 127, 15], [101, 135, 215], [101, 138, 15], [101, 139, 215], [101, 146, 215], [101, 147, 133], [101, 151, 15], [101, 153, 215], [101, 154, 215], [101, 156, 133], [101, 160, 133], [101, 161, 133], [101, 165, 15], [101, 166, 133], [101, 167, 244], [101, 172, 133], [101, 177, 593], [101, 182, 133], [101, 185, 133], [101, 186, 272], [101, 188, 529], [101, 189, 529], [101, 193, 593], [101, 195, 133], [101, 197, 215], [101, 201, 529], [101, 202, 529], [101, 203, 215], [101, 207, 272], [101, 214, 133], [101, 224, 133], [101, 225, 15], [101, 226, 133], [101, 231, 133], [101, 234, 15], [101, 235, 133], [101, 236, 133], [101, 237, 244], [101, 239, 133], [101, 248, 529], [101, 250, 133], [101, 255, 529], [101, 256, 15], [101, 257, 244], [101, 262, 133], [101, 263, 244], [101, 266, 133], [101, 267, 133], [101, 272, 467], [101, 280, 133], [101, 282, 529], [101, 290, 15], [101, 293, 15], [101, 294, 15], [101, 299, 15], [101, 300, 272], [101, 352, 15], [101, 354, 15], [101, 362, 133], [101, 366, 244], [101, 369, 15], [101, 376, 473], [101, 389, 473], [101, 399, 133], [101, 403, 529], [101, 434, 15], [101, 449, 593], [101, 464, 467], [101, 465, 467], [101, 466, 467], [101, 468, 272], [101, 469, 133], [101, 481, 529], [101, 483, 529], [101, 487, 529], [101, 491, 467], [101, 502, 15], [101, 503, 593], [101, 505, 244], [101, 516, 244], [101, 521, 467], [101, 522, 467], [101, 527, 529], [101, 528, 529], [101, 538, 272], [101, 548, 215], [101, 552, 272], [101, 553, 15], [101, 554, 15], [101, 556, 215], [101, 558, 244], [101, 559, 15], [101, 575, 529], [101, 577, 467], [101, 581, 467], [101, 586, 133], [101, 591, 244], [101, 595, 467], [101, 597, 529], [101, 598, 529], [101, 604, 529], [101, 621, 15], [101, 629, 529], [101, 635, 133], [101, 636, 467], [101, 641, 15], [101, 642, 529], [101, 649, 15], [102, 103, 22], [102, 122, 10], [102, 138, 10], [102, 180, 594], [102, 200, 10], [102, 264, 551], [102, 280, 641], [102, 282, 642], [102, 292, 450], [102, 296, 10], [102, 298, 10], [102, 395, 551], [102, 433, 551], [102, 504, 567], [102, 532, 551], [102, 561, 10], [102, 603, 10], [103, 103, 22], [103, 112, 22], [103, 119, 22], [103, 122, 10], [103, 136, 22], [103, 137, 22], [103, 138, 10], [103, 148, 22], [103, 149, 22], [103, 162, 22], [103, 164, 22], [103, 169, 22], [103, 171, 22], [103, 173, 22], [103, 175, 22], [103, 178, 22], [103, 180, 594], [103, 181, 22], [103, 186, 595], [103, 194, 22], [103, 200, 10], [103, 204, 22], [103, 207, 595], [103, 222, 22], [103, 232, 22], [103, 233, 22], [103, 240, 22], [103, 242, 22], [103, 245, 22], [103, 254, 22], [103, 261, 22], [103, 264, 551], [103, 269, 22], [103, 271, 22], [103, 277, 22], [103, 279, 22], [103, 280, 641], [103, 281, 22], [103, 282, 642], [103, 288, 22], [103, 292, 450], [103, 295, 22], [103, 296, 10], [103, 298, 10], [103, 300, 595], [103, 316, 318], [103, 365, 22], [103, 377, 22], [103, 379, 22], [103, 385, 22], [103, 395, 551], [103, 401, 22], [103, 402, 22], [103, 433, 551], [103, 468, 595], [103, 471, 22], [103, 472, 22], [103, 490, 22], [103, 498, 22], [103, 500, 22], [103, 504, 567], [103, 523, 22], [103, 526, 22], [103, 532, 551], [103, 538, 595], [103, 552, 595], [103, 560, 22], [103, 561, 10], [103, 563, 22], [103, 600, 22], [103, 603, 10], [103, 611, 22], [103, 650, 22], [103, 709, 22], [103, 715, 22], [104, 108, 470], [104, 122, 10], [104, 132, 470], [104, 135, 470], [104, 138, 10], [104, 139, 470], [104, 146, 470], [104, 153, 470], [104, 154, 470], [104, 167, 401], [104, 177, 449], [104, 191, 462], [104, 193, 449], [104, 197, 470], [104, 200, 10], [104, 203, 470], [104, 211, 462], [104, 215, 470], [104, 228, 470], [104, 241, 470], [104, 264, 551], [104, 283, 643], [104, 296, 10], [104, 298, 10], [104, 359, 470], [104, 387, 149], [104, 394, 643], [104, 395, 551], [104, 406, 643], [104, 410, 643], [104, 411, 643], [104, 412, 643], [104, 414, 643], [104, 416, 643], [104, 417, 643], [104, 418, 643], [104, 420, 643], [104, 421, 643], [104, 422, 643], [104, 425, 458], [104, 433, 551], [104, 448, 458], [104, 459, 462], [104, 460, 462], [104, 461, 462], [104, 462, 458], [104, 463, 462], [104, 503, 449], [104, 514, 643], [104, 532, 551], [104, 537, 462], [104, 539, 470], [104, 544, 643], [104, 548, 470], [104, 556, 470], [104, 558, 401], [104, 561, 10], [104, 580, 643], [104, 585, 643], [104, 591, 401], [104, 603, 10], [104, 610, 462], [105, 124, 508], [105, 275, 508], [105, 283, 508], [105, 286, 508], [105, 297, 508], [105, 355, 508], [105, 388, 508], [105, 394, 508], [105, 405, 508], [105, 406, 508], [105, 408, 508], [105, 410, 508], [105, 411, 508], [105, 412, 508], [105, 413, 508], [105, 414, 508], [105, 416, 508], [105, 417, 508], [105, 418, 508], [105, 419, 508], [105, 420, 508], [105, 421, 508], [105, 422, 508], [105, 423, 508], [105, 438, 508], [105, 512, 508], [105, 513, 508], [105, 514, 508], [105, 544, 508], [105, 557, 508], [105, 580, 508], [105, 585, 508], [105, 643, 508], [105, 648, 508], [106, 191, 458], [106, 211, 458], [106, 425, 458], [106, 448, 458], [106, 459, 458], [106, 460, 458], [106, 461, 458], [106, 462, 458], [106, 463, 458], [106, 537, 458], [106, 610, 458], [107, 108, 30], [107, 113, 64], [107, 121, 64], [107, 122, 138], [107, 123, 511], [107, 132, 96], [107, 133, 15], [107, 135, 30], [107, 138, 294], [107, 139, 30], [107, 142, 133], [107, 146, 30], [107, 153, 30], [107, 154, 30], [107, 157, 133], [107, 158, 511], [107, 165, 33], [107, 167, 456], [107, 168, 15], [107, 172, 133], [107, 176, 133], [107, 180, 511], [107, 188, 64], [107, 189, 64], [107, 197, 30], [107, 200, 138], [107, 201, 64], [107, 202, 64], [107, 203, 30], [107, 210, 133], [107, 214, 133], [107, 215, 30], [107, 228, 30], [107, 237, 456], [107, 238, 511], [107, 241, 96], [107, 242, 133], [107, 244, 133], [107, 247, 546], [107, 248, 64], [107, 251, 546], [107, 255, 64], [107, 257, 456], [107, 263, 456], [107, 264, 41], [107, 272, 15], [107, 273, 511], [107, 274, 511], [107, 280, 641], [107, 282, 64], [107, 283, 413], [107, 291, 15], [107, 296, 138], [107, 297, 413], [107, 298, 138], [107, 351, 96], [107, 353, 11], [107, 357, 15], [107, 359, 30], [107, 366, 456], [107, 394, 413], [107, 395, 41], [107, 405, 413], [107, 406, 413], [107, 409, 473], [107, 410, 413], [107, 411, 413], [107, 412, 413], [107, 414, 413], [107, 416, 413], [107, 417, 133], [107, 418, 413], [107, 420, 413], [107, 421, 413], [107, 422, 413], [107, 425, 11], [107, 436, 546], [107, 448, 11], [107, 455, 456], [107, 457, 456], [107, 470, 96], [107, 481, 64], [107, 488, 511], [107, 489, 511], [107, 505, 456], [107, 510, 511], [107, 512, 413], [107, 514, 413], [107, 515, 456], [107, 516, 456], [107, 519, 15], [107, 527, 64], [107, 539, 30], [107, 544, 413], [107, 545, 11], [107, 547, 511], [107, 548, 30], [107, 555, 15], [107, 556, 30], [107, 557, 413], [107, 558, 456], [107, 561, 502], [107, 567, 511], [107, 579, 511], [107, 580, 413], [107, 585, 413], [107, 588, 511], [107, 589, 511], [107, 591, 456], [107, 598, 64], [107, 603, 294], [107, 604, 64], [107, 620, 511], [107, 623, 456], [107, 629, 64], [107, 642, 64], [107, 643, 413], [107, 644, 133], [108, 108, 36], [108, 110, 30], [108, 114, 470], [108, 118, 30], [108, 120, 96], [108, 122, 97], [108, 123, 228], [108, 128, 470], [108, 129, 470], [108, 132, 36], [108, 135, 36], [108, 138, 97], [108, 139, 36], [108, 142, 470], [108, 143, 470], [108, 144, 470], [108, 145, 470], [108, 146, 36], [108, 147, 30], [108, 151, 96], [108, 153, 36], [108, 154, 36], [108, 156, 30], [108, 157, 228], [108, 158, 228], [108, 160, 30], [108, 161, 30], [108, 165, 96], [108, 166, 30], [108, 167, 457], [108, 168, 97], [108, 172, 30], [108, 174, 470], [108, 176, 215], [108, 179, 470], [108, 180, 228], [108, 182, 30], [108, 183, 470], [108, 184, 470], [108, 185, 30], [108, 190, 470], [108, 195, 30], [108, 197, 36], [108, 200, 97], [108, 203, 36], [108, 210, 215], [108, 213, 470], [108, 214, 30], [108, 215, 36], [108, 216, 470], [108, 220, 470], [108, 224, 30], [108, 225, 96], [108, 226, 30], [108, 228, 36], [108, 231, 30], [108, 235, 30], [108, 236, 30], [108, 237, 457], [108, 238, 228], [108, 239, 30], [108, 241, 36], [108, 242, 215], [108, 244, 457], [108, 247, 539], [108, 250, 30], [108, 253, 470], [108, 256, 96], [108, 257, 457], [108, 259, 470], [108, 262, 30], [108, 263, 457], [108, 266, 30], [108, 267, 30], [108, 268, 470], [108, 273, 228], [108, 274, 228], [108, 280, 30], [108, 282, 642], [108, 284, 470], [108, 290, 30], [108, 293, 30], [108, 294, 96], [108, 296, 97], [108, 298, 97], [108, 299, 96], [108, 351, 36], [108, 352, 96], [108, 353, 97], [108, 354, 96], [108, 357, 545], [108, 359, 36], [108, 362, 30], [108, 366, 457], [108, 387, 470], [108, 399, 30], [108, 409, 39], [108, 417, 215], [108, 424, 39], [108, 425, 545], [108, 428, 470], [108, 436, 539], [108, 448, 545], [108, 455, 457], [108, 469, 30], [108, 470, 36], [108, 486, 470], [108, 488, 228], [108, 489, 99], [108, 502, 96], [108, 505, 457], [108, 510, 228], [108, 511, 99], [108, 515, 457], [108, 516, 457], [108, 530, 470], [108, 539, 36], [108, 545, 39], [108, 547, 228], [108, 548, 36], [108, 553, 96], [108, 555, 39], [108, 556, 36], [108, 558, 457], [108, 559, 96], [108, 561, 97], [108, 567, 99], [108, 574, 470], [108, 579, 228], [108, 586, 30], [108, 588, 228], [108, 589, 228], [108, 591, 457], [108, 603, 97], [108, 606, 97], [108, 612, 470], [108, 620, 99], [108, 628, 470], [108, 635, 30], [108, 637, 99], [108, 641, 96], [108, 644, 215], [108, 649, 96], [108, 712, 39], [109, 109, 582], [109, 111, 582], [109, 113, 627], [109, 121, 627], [109, 123, 638], [109, 128, 582], [109, 129, 582], [109, 130, 582], [109, 134, 582], [109, 157, 638], [109, 158, 638], [109, 167, 531], [109, 170, 582], [109, 180, 638], [109, 188, 627], [109, 189, 627], [109, 192, 582], [109, 198, 582], [109, 201, 627], [109, 202, 627], [109, 208, 582], [109, 216, 582], [109, 229, 582], [109, 234, 582], [109, 237, 531], [109, 238, 638], [109, 239, 582], [109, 243, 582], [109, 244, 531], [109, 247, 626], [109, 248, 627], [109, 249, 582], [109, 251, 582], [109, 252, 582], [109, 253, 582], [109, 255, 627], [109, 257, 531], [109, 260, 582], [109, 263, 531], [109, 264, 582], [109, 266, 582], [109, 273, 638], [109, 274, 638], [109, 276, 582], [109, 280, 582], [109, 282, 627], [109, 299, 495], [109, 352, 582], [109, 363, 582], [109, 366, 531], [109, 395, 582], [109, 396, 582], [109, 403, 627], [109, 426, 531], [109, 428, 582], [109, 429, 582], [109, 430, 582], [109, 431, 582], [109, 432, 582], [109, 433, 582], [109, 434, 582], [109, 435, 582], [109, 436, 626], [109, 453, 531], [109, 454, 531], [109, 455, 531], [109, 456, 531], [109, 457, 531], [109, 481, 627], [109, 487, 627], [109, 488, 638], [109, 489, 638], [109, 492, 582], [109, 494, 582], [109, 505, 531], [109, 510, 638], [109, 511, 638], [109, 515, 531], [109, 516, 531], [109, 517, 531], [109, 527, 627], [109, 528, 627], [109, 530, 582], [109, 540, 582], [109, 546, 626], [109, 547, 638], [109, 558, 531], [109, 567, 638], [109, 574, 582], [109, 575, 627], [109, 579, 638], [109, 584, 582], [109, 588, 638], [109, 589, 638], [109, 591, 531], [109, 592, 582], [109, 597, 627], [109, 598, 627], [109, 600, 582], [109, 601, 582], [109, 604, 627], [109, 608, 582], [109, 612, 582], [109, 616, 582], [109, 620, 638], [109, 621, 582], [109, 622, 582], [109, 623, 531], [109, 625, 582], [109, 626, 582], [109, 628, 582], [109, 629, 627], [109, 631, 582], [109, 632, 531], [109, 633, 582], [109, 635, 582], [109, 637, 638], [109, 641, 582], [109, 642, 627], [109, 649, 495], [110, 113, 64], [110, 121, 64], [110, 122, 294], [110, 123, 511], [110, 132, 96], [110, 133, 15], [110, 135, 30], [110, 138, 294], [110, 139, 30], [110, 142, 15], [110, 146, 30], [110, 153, 30], [110, 154, 30], [110, 157, 15], [110, 158, 511], [110, 165, 33], [110, 167, 456], [110, 168, 15], [110, 172, 15], [110, 176, 15], [110, 180, 511], [110, 188, 64], [110, 189, 64], [110, 197, 30], [110, 200, 294], [110, 201, 64], [110, 202, 64], [110, 203, 30], [110, 210, 15], [110, 214, 15], [110, 215, 30], [110, 228, 30], [110, 237, 456], [110, 238, 511], [110, 241, 96], [110, 242, 15], [110, 244, 15], [110, 247, 546], [110, 248, 64], [110, 251, 546], [110, 255, 64], [110, 257, 456], [110, 263, 456], [110, 264, 41], [110, 272, 15], [110, 273, 511], [110, 274, 511], [110, 282, 64], [110, 283, 413], [110, 291, 15], [110, 296, 294], [110, 297, 413], [110, 298, 294], [110, 351, 96], [110, 353, 11], [110, 357, 15], [110, 359, 30], [110, 366, 456], [110, 394, 413], [110, 395, 41], [110, 405, 413], [110, 406, 413], [110, 409, 473], [110, 410, 413], [110, 411, 413], [110, 412, 413], [110, 414, 413], [110, 416, 413], [110, 417, 15], [110, 418, 413], [110, 420, 413], [110, 421, 413], [110, 422, 413], [110, 425, 11], [110, 436, 546], [110, 448, 11], [110, 455, 456], [110, 457, 456], [110, 470, 96], [110, 481, 64], [110, 488, 511], [110, 489, 511], [110, 505, 456], [110, 510, 511], [110, 512, 413], [110, 514, 413], [110, 515, 456], [110, 516, 456], [110, 519, 15], [110, 527, 64], [110, 539, 30], [110, 544, 413], [110, 545, 11], [110, 547, 511], [110, 548, 30], [110, 555, 15], [110, 556, 30], [110, 557, 413], [110, 558, 456], [110, 561, 502], [110, 567, 511], [110, 579, 511], [110, 580, 413], [110, 585, 413], [110, 588, 511], [110, 589, 511], [110, 591, 456], [110, 598, 64], [110, 603, 294], [110, 604, 64], [110, 620, 511], [110, 623, 456], [110, 629, 64], [110, 642, 64], [110, 643, 413], [110, 644, 15], [111, 128, 582], [111, 129, 582], [111, 180, 582], [111, 192, 582], [111, 216, 582], [111, 234, 582], [111, 239, 582], [111, 243, 582], [111, 249, 582], [111, 251, 582], [111, 252, 582], [111, 253, 582], [111, 260, 582], [111, 264, 551], [111, 266, 582], [111, 280, 582], [111, 299, 582], [111, 352, 582], [111, 363, 582], [111, 395, 551], [111, 428, 582], [111, 429, 582], [111, 430, 582], [111, 431, 582], [111, 432, 582], [111, 433, 551], [111, 434, 582], [111, 435, 582], [111, 494, 582], [111, 530, 582], [111, 532, 551], [111, 574, 582], [111, 592, 582], [111, 600, 582], [111, 612, 582], [111, 621, 582], [111, 622, 582], [111, 625, 582], [111, 626, 582], [111, 628, 582], [111, 631, 582], [111, 635, 582], [111, 641, 582], [111, 649, 582], [112, 122, 10], [112, 138, 10], [112, 180, 594], [112, 200, 10], [112, 264, 551], [112, 280, 641], [112, 296, 10], [112, 298, 10], [112, 395, 551], [112, 433, 551], [112, 532, 551], [112, 561, 10], [112, 603, 10], [113, 118, 64], [113, 120, 64], [113, 123, 487], [113, 128, 627], [113, 129, 627], [113, 133, 529], [113, 138, 64], [113, 142, 529], [113, 147, 64], [113, 151, 64], [113, 154, 529], [113, 155, 587], [113, 156, 64], [113, 157, 529], [113, 158, 487], [113, 160, 64], [113, 161, 64], [113, 166, 64], [113, 168, 529], [113, 172, 529], [113, 175, 483], [113, 176, 529], [113, 177, 193], [113, 180, 627], [113, 182, 64], [113, 185, 64], [113, 189, 483], [113, 191, 459], [113, 192, 627], [113, 195, 64], [113, 198, 483], [113, 208, 483], [113, 210, 529], [113, 211, 459], [113, 214, 529], [113, 215, 529], [113, 216, 627], [113, 224, 64], [113, 226, 64], [113, 229, 483], [113, 230, 617], [113, 231, 64], [113, 234, 627], [113, 235, 64], [113, 236, 64], [113, 238, 487], [113, 239, 627], [113, 242, 529], [113, 243, 627], [113, 244, 529], [113, 247, 404], [113, 249, 627], [113, 250, 64], [113, 251, 627], [113, 252, 627], [113, 253, 627], [113, 256, 64], [113, 260, 627], [113, 262, 64], [113, 264, 483], [113, 266, 627], [113, 267, 64], [113, 272, 529], [113, 273, 487], [113, 274, 487], [113, 275, 423], [113, 280, 627], [113, 283, 412], [113, 286, 423], [113, 290, 64], [113, 291, 529], [113, 293, 64], [113, 294, 64], [113, 297, 423], [113, 299, 627], [113, 352, 627], [113, 354, 64], [113, 355, 423], [113, 357, 529], [113, 362, 64], [113, 363, 627], [113, 394, 412], [113, 395, 627], [113, 396, 483], [113, 399, 64], [113, 405, 423], [113, 406, 412], [113, 409, 529], [113, 410, 412], [113, 411, 412], [113, 412, 423], [113, 413, 423], [113, 414, 412], [113, 416, 412], [113, 417, 529], [113, 418, 412], [113, 420, 412], [113, 421, 412], [113, 422, 412], [113, 428, 627], [113, 429, 627], [113, 430, 627], [113, 431, 627], [113, 432, 627], [113, 433, 627], [113, 434, 627], [113, 435, 627], [113, 436, 404], [113, 438, 423], [113, 439, 617], [113, 461, 459], [113, 463, 459], [113, 469, 64], [113, 473, 529], [113, 488, 487], [113, 489, 487], [113, 494, 627], [113, 503, 193], [113, 507, 617], [113, 510, 487], [113, 511, 487], [113, 512, 423], [113, 514, 423], [113, 519, 529], [113, 530, 627], [113, 537, 459], [113, 540, 483], [113, 542, 230], [113, 543, 230], [113, 544, 412], [113, 546, 404], [113, 547, 487], [113, 553, 64], [113, 555, 529], [113, 557, 423], [113, 559, 64], [113, 567, 487], [113, 574, 627], [113, 579, 487], [113, 580, 412], [113, 582, 627], [113, 585, 412], [113, 586, 64], [113, 588, 487], [113, 589, 487], [113, 592, 627], [113, 600, 627], [113, 601, 483], [113, 608, 483], [113, 610, 459], [113, 612, 627], [113, 616, 483], [113, 620, 487], [113, 621, 627], [113, 622, 627], [113, 625, 627], [113, 626, 627], [113, 628, 627], [113, 631, 627], [113, 633, 483], [113, 635, 627], [113, 637, 487], [113, 638, 627], [113, 641, 627], [113, 643, 423], [113, 644, 529], [113, 648, 423], [113, 649, 627], [114, 132, 470], [114, 135, 470], [114, 139, 470], [114, 146, 470], [114, 153, 470], [114, 154, 470], [114, 177, 449], [114, 191, 462], [114, 193, 449], [114, 197, 470], [114, 203, 470], [114, 211, 462], [114, 215, 470], [114, 228, 470], [114, 241, 470], [114, 299, 495], [114, 359, 470], [114, 387, 149], [114, 425, 458], [114, 448, 458], [114, 459, 462], [114, 460, 462], [114, 461, 462], [114, 462, 458], [114, 463, 462], [114, 503, 449], [114, 537, 462], [114, 539, 470], [114, 548, 470], [114, 556, 470], [114, 610, 462], [114, 649, 495], [115, 122, 10], [115, 138, 10], [115, 167, 401], [115, 191, 462], [115, 200, 10], [115, 211, 462], [115, 264, 551], [115, 283, 643], [115, 296, 10], [115, 298, 10], [115, 387, 149], [115, 394, 643], [115, 395, 551], [115, 406, 643], [115, 410, 643], [115, 411, 643], [115, 412, 643], [115, 414, 643], [115, 416, 643], [115, 417, 643], [115, 418, 643], [115, 420, 643], [115, 421, 643], [115, 422, 643], [115, 425, 458], [115, 433, 551], [115, 448, 458], [115, 459, 462], [115, 460, 462], [115, 461, 462], [115, 462, 458], [115, 463, 462], [115, 514, 643], [115, 532, 551], [115, 537, 462], [115, 544, 643], [115, 558, 401], [115, 561, 10], [115, 580, 643], [115, 585, 643], [115, 591, 401], [115, 603, 10], [115, 610, 462], [116, 480, 533], [117, 133, 467], [117, 142, 467], [117, 154, 467], [117, 157, 467], [117, 165, 465], [117, 168, 467], [117, 172, 467], [117, 176, 467], [117, 177, 520], [117, 193, 520], [117, 210, 467], [117, 214, 467], [117, 215, 467], [117, 242, 467], [117, 244, 467], [117, 272, 467], [117, 291, 467], [117, 357, 467], [117, 390, 467], [117, 407, 467], [117, 409, 467], [117, 417, 467], [117, 449, 520], [117, 473, 467], [117, 503, 520], [117, 518, 520], [117, 519, 467], [117, 555, 467], [117, 593, 520], [117, 644, 467], [117, 714, 467], [118, 121, 64], [118, 122, 138], [118, 123, 511], [118, 132, 96], [118, 133, 15], [118, 135, 30], [118, 138, 294], [118, 139, 30], [118, 142, 133], [118, 146, 30], [118, 153, 30], [118, 154, 30], [118, 157, 133], [118, 158, 511], [118, 165, 33], [118, 167, 456], [118, 168, 15], [118, 172, 133], [118, 176, 133], [118, 180, 511], [118, 188, 64], [118, 189, 64], [118, 197, 30], [118, 200, 138], [118, 201, 64], [118, 202, 64], [118, 203, 30], [118, 210, 133], [118, 214, 133], [118, 215, 30], [118, 228, 30], [118, 237, 456], [118, 238, 511], [118, 241, 96], [118, 242, 133], [118, 244, 133], [118, 247, 546], [118, 248, 64], [118, 251, 546], [118, 255, 64], [118, 257, 456], [118, 263, 456], [118, 264, 41], [118, 272, 15], [118, 273, 511], [118, 274, 511], [118, 282, 64], [118, 283, 413], [118, 291, 15], [118, 296, 138], [118, 297, 413], [118, 298, 138], [118, 351, 96], [118, 353, 11], [118, 357, 15], [118, 359, 30], [118, 366, 456], [118, 394, 413], [118, 395, 41], [118, 405, 413], [118, 406, 413], [118, 409, 473], [118, 410, 413], [118, 411, 413], [118, 412, 413], [118, 414, 413], [118, 416, 413], [118, 417, 133], [118, 418, 413], [118, 420, 413], [118, 421, 413], [118, 422, 413], [118, 425, 11], [118, 436, 546], [118, 448, 11], [118, 455, 456], [118, 457, 456], [118, 470, 96], [118, 481, 64], [118, 488, 511], [118, 489, 511], [118, 505, 456], [118, 510, 511], [118, 512, 413], [118, 514, 413], [118, 515, 456], [118, 516, 456], [118, 519, 15], [118, 527, 64], [118, 539, 30], [118, 544, 413], [118, 545, 11], [118, 547, 511], [118, 548, 30], [118, 555, 15], [118, 556, 30], [118, 557, 413], [118, 558, 456], [118, 561, 502], [118, 567, 511], [118, 579, 511], [118, 580, 413], [118, 585, 413], [118, 588, 511], [118, 589, 511], [118, 591, 456], [118, 598, 64], [118, 603, 294], [118, 604, 64], [118, 620, 511], [118, 623, 456], [118, 629, 64], [118, 642, 64], [118, 643, 413], [118, 644, 133], [119, 122, 31], [119, 138, 31], [119, 180, 594], [119, 200, 31], [119, 280, 641], [119, 296, 31], [119, 298, 31], [119, 561, 31], [119, 603, 31], [120, 121, 64], [120, 122, 502], [120, 123, 511], [120, 132, 96], [120, 133, 15], [120, 135, 96], [120, 138, 502], [120, 139, 96], [120, 142, 15], [120, 146, 96], [120, 153, 96], [120, 154, 96], [120, 157, 15], [120, 158, 511], [120, 165, 33], [120, 166, 132], [120, 167, 456], [120, 168, 15], [120, 172, 15], [120, 176, 15], [120, 180, 511], [120, 188, 64], [120, 189, 64], [120, 197, 96], [120, 200, 502], [120, 201, 64], [120, 202, 64], [120, 203, 96], [120, 210, 15], [120, 214, 15], [120, 215, 96], [120, 228, 96], [120, 237, 456], [120, 238, 511], [120, 241, 96], [120, 242, 15], [120, 244, 15], [120, 247, 546], [120, 248, 64], [120, 251, 546], [120, 255, 64], [120, 257, 456], [120, 263, 456], [120, 264, 41], [120, 272, 15], [120, 273, 511], [120, 274, 511], [120, 282, 64], [120, 283, 413], [120, 291, 15], [120, 296, 502], [120, 297, 413], [120, 298, 502], [120, 351, 96], [120, 353, 11], [120, 357, 15], [120, 359, 96], [120, 366, 456], [120, 394, 413], [120, 395, 41], [120, 405, 413], [120, 406, 413], [120, 409, 473], [120, 410, 413], [120, 411, 413], [120, 412, 413], [120, 414, 413], [120, 416, 413], [120, 417, 15], [120, 418, 413], [120, 420, 413], [120, 421, 413], [120, 422, 413], [120, 425, 11], [120, 436, 546], [120, 448, 11], [120, 455, 456], [120, 457, 456], [120, 470, 96], [120, 481, 64], [120, 488, 511], [120, 489, 511], [120, 505, 456], [120, 510, 511], [120, 512, 413], [120, 514, 413], [120, 515, 456], [120, 516, 456], [120, 519, 15], [120, 527, 64], [120, 539, 96], [120, 544, 413], [120, 545, 11], [120, 547, 511], [120, 548, 96], [120, 555, 15], [120, 556, 96], [120, 557, 413], [120, 558, 456], [120, 561, 502], [120, 567, 511], [120, 579, 511], [120, 580, 413], [120, 585, 413], [120, 588, 511], [120, 589, 511], [120, 591, 456], [120, 598, 64], [120, 603, 502], [120, 604, 64], [120, 620, 511], [120, 623, 456], [120, 629, 64], [120, 642, 64], [120, 643, 413], [120, 644, 15], [121, 123, 487], [121, 128, 627], [121, 129, 627], [121, 133, 529], [121, 138, 64], [121, 142, 529], [121, 147, 64], [121, 151, 64], [121, 154, 529], [121, 155, 587], [121, 156, 64], [121, 157, 529], [121, 158, 487], [121, 160, 64], [121, 161, 64], [121, 166, 64], [121, 168, 529], [121, 172, 529], [121, 175, 483], [121, 176, 529], [121, 177, 193], [121, 180, 627], [121, 182, 64], [121, 185, 64], [121, 189, 483], [121, 191, 459], [121, 192, 627], [121, 195, 64], [121, 198, 483], [121, 208, 483], [121, 210, 529], [121, 211, 459], [121, 214, 529], [121, 215, 529], [121, 216, 627], [121, 224, 64], [121, 226, 64], [121, 229, 483], [121, 230, 617], [121, 231, 64], [121, 234, 627], [121, 235, 64], [121, 236, 64], [121, 238, 487], [121, 239, 627], [121, 242, 529], [121, 243, 627], [121, 244, 529], [121, 247, 404], [121, 249, 627], [121, 250, 64], [121, 251, 627], [121, 252, 627], [121, 253, 627], [121, 256, 64], [121, 260, 627], [121, 262, 64], [121, 264, 483], [121, 266, 627], [121, 267, 64], [121, 272, 529], [121, 273, 487], [121, 274, 487], [121, 275, 423], [121, 280, 627], [121, 283, 412], [121, 286, 423], [121, 290, 64], [121, 291, 529], [121, 293, 64], [121, 294, 64], [121, 297, 423], [121, 299, 627], [121, 352, 627], [121, 354, 64], [121, 355, 423], [121, 357, 529], [121, 362, 64], [121, 363, 627], [121, 394, 412], [121, 395, 627], [121, 396, 483], [121, 399, 64], [121, 405, 423], [121, 406, 412], [121, 409, 529], [121, 410, 412], [121, 411, 412], [121, 412, 423], [121, 413, 423], [121, 414, 412], [121, 416, 412], [121, 417, 529], [121, 418, 412], [121, 420, 412], [121, 421, 412], [121, 422, 412], [121, 428, 627], [121, 429, 627], [121, 430, 627], [121, 431, 627], [121, 432, 627], [121, 433, 627], [121, 434, 627], [121, 435, 627], [121, 436, 404], [121, 438, 423], [121, 439, 617], [121, 461, 459], [121, 463, 459], [121, 469, 64], [121, 473, 529], [121, 488, 487], [121, 489, 487], [121, 494, 627], [121, 503, 193], [121, 507, 617], [121, 510, 487], [121, 511, 487], [121, 512, 423], [121, 514, 423], [121, 519, 529], [121, 530, 627], [121, 537, 459], [121, 540, 483], [121, 542, 230], [121, 543, 230], [121, 544, 412], [121, 546, 404], [121, 547, 487], [121, 553, 64], [121, 555, 529], [121, 557, 423], [121, 559, 64], [121, 567, 487], [121, 574, 627], [121, 579, 487], [121, 580, 412], [121, 582, 627], [121, 585, 412], [121, 586, 64], [121, 588, 487], [121, 589, 487], [121, 592, 627], [121, 600, 627], [121, 601, 483], [121, 608, 483], [121, 610, 459], [121, 612, 627], [121, 616, 483], [121, 620, 487], [121, 621, 627], [121, 622, 627], [121, 625, 627], [121, 626, 627], [121, 628, 627], [121, 631, 627], [121, 633, 483], [121, 635, 627], [121, 637, 487], [121, 638, 627], [121, 641, 627], [121, 643, 423], [121, 644, 529], [121, 648, 423], [121, 649, 627], [122, 123, 571], [122, 124, 409], [122, 127, 11], [122, 129, 10], [122, 131, 73], [122, 132, 97], [122, 135, 97], [122, 136, 10], [122, 137, 31], [122, 138, 294], [122, 139, 97], [122, 140, 448], [122, 141, 31], [122, 146, 97], [122, 147, 138], [122, 148, 10], [122, 149, 10], [122, 150, 73], [122, 151, 502], [122, 152, 448], [122, 153, 97], [122, 154, 97], [122, 156, 138], [122, 157, 571], [122, 158, 571], [122, 160, 138], [122, 161, 138], [122, 162, 31], [122, 164, 10], [122, 165, 11], [122, 166, 138], [122, 167, 426], [122, 169, 10], [122, 172, 138], [122, 173, 10], [122, 175, 10], [122, 177, 448], [122, 178, 10], [122, 179, 10], [122, 180, 571], [122, 182, 138], [122, 185, 138], [122, 187, 31], [122, 190, 10], [122, 191, 425], [122, 193, 448], [122, 194, 31], [122, 195, 138], [122, 196, 448], [122, 197, 97], [122, 199, 448], [122, 202, 31], [122, 203, 97], [122, 205, 448], [122, 206, 448], [122, 211, 425], [122, 212, 31], [122, 214, 138], [122, 215, 97], [122, 218, 31], [122, 219, 31], [122, 220, 10], [122, 222, 31], [122, 224, 138], [122, 225, 11], [122, 226, 138], [122, 227, 448], [122, 228, 97], [122, 231, 138], [122, 232, 31], [122, 233, 10], [122, 234, 11], [122, 235, 138], [122, 236, 138], [122, 237, 426], [122, 238, 571], [122, 239, 138], [122, 240, 31], [122, 241, 97], [122, 243, 448], [122, 244, 426], [122, 245, 31], [122, 246, 31], [122, 249, 448], [122, 250, 138], [122, 253, 10], [122, 254, 31], [122, 256, 502], [122, 257, 426], [122, 258, 448], [122, 259, 10], [122, 262, 138], [122, 263, 426], [122, 265, 448], [122, 266, 138], [122, 267, 138], [122, 268, 10], [122, 269, 10], [122, 270, 448], [122, 271, 10], [122, 273, 571], [122, 274, 571], [122, 275, 409], [122, 277, 31], [122, 279, 10], [122, 280, 138], [122, 283, 409], [122, 286, 409], [122, 287, 31], [122, 288, 10], [122, 289, 448], [122, 290, 294], [122, 292, 448], [122, 293, 294], [122, 294, 502], [122, 297, 409], [122, 298, 31], [122, 299, 502], [122, 351, 97], [122, 352, 11], [122, 354, 502], [122, 355, 409], [122, 359, 97], [122, 361, 448], [122, 362, 138], [122, 366, 426], [122, 368, 545], [122, 369, 11], [122, 371, 613], [122, 384, 31], [122, 387, 10], [122, 388, 409], [122, 393, 448], [122, 394, 409], [122, 398, 448], [122, 399, 138], [122, 402, 31], [122, 405, 409], [122, 406, 409], [122, 408, 409], [122, 410, 409], [122, 411, 409], [122, 412, 409], [122, 413, 409], [122, 414, 409], [122, 416, 409], [122, 417, 409], [122, 418, 409], [122, 419, 409], [122, 420, 409], [122, 421, 409], [122, 422, 409], [122, 423, 409], [122, 425, 613], [122, 430, 448], [122, 431, 448], [122, 432, 448], [122, 435, 448], [122, 438, 409], [122, 441, 409], [122, 444, 448], [122, 445, 448], [122, 446, 448], [122, 449, 448], [122, 450, 448], [122, 451, 448], [122, 452, 448], [122, 454, 426], [122, 455, 426], [122, 456, 426], [122, 457, 426], [122, 458, 613], [122, 459, 425], [122, 460, 425], [122, 461, 425], [122, 462, 425], [122, 463, 425], [122, 469, 138], [122, 470, 97], [122, 474, 448], [122, 484, 448], [122, 488, 571], [122, 489, 571], [122, 490, 31], [122, 497, 448], [122, 502, 11], [122, 503, 448], [122, 505, 426], [122, 508, 409], [122, 510, 571], [122, 511, 571], [122, 512, 409], [122, 513, 409], [122, 514, 409], [122, 515, 426], [122, 516, 426], [122, 517, 426], [122, 518, 448], [122, 519, 73], [122, 520, 443], [122, 524, 448], [122, 530, 10], [122, 534, 31], [122, 537, 425], [122, 539, 97], [122, 544, 409], [122, 545, 39], [122, 547, 571], [122, 548, 97], [122, 549, 448], [122, 550, 448], [122, 553, 502], [122, 554, 11], [122, 556, 97], [122, 557, 409], [122, 558, 426], [122, 559, 502], [122, 561, 31], [122, 563, 10], [122, 567, 571], [122, 574, 10], [122, 578, 10], [122, 579, 571], [122, 580, 409], [122, 583, 448], [122, 585, 409], [122, 586, 138], [122, 588, 571], [122, 589, 571], [122, 591, 426], [122, 593, 448], [122, 594, 571], [122, 596, 545], [122, 599, 448], [122, 600, 10], [122, 602, 448], [122, 604, 31], [122, 605, 448], [122, 606, 448], [122, 610, 425], [122, 611, 31], [122, 615, 448], [122, 620, 571], [122, 621, 11], [122, 623, 426], [122, 624, 73], [122, 625, 73], [122, 628, 10], [122, 632, 426], [122, 634, 448], [122, 635, 138], [122, 637, 571], [122, 638, 571], [122, 641, 11], [122, 643, 409], [122, 646, 448], [122, 647, 448], [122, 648, 409], [122, 649, 11], [122, 719, 39], [123, 128, 638], [123, 129, 638], [123, 132, 99], [123, 135, 228], [123, 138, 511], [123, 139, 228], [123, 146, 228], [123, 147, 511], [123, 151, 511], [123, 153, 228], [123, 154, 228], [123, 156, 511], [123, 160, 511], [123, 161, 511], [123, 166, 511], [123, 168, 571], [123, 172, 511], [123, 180, 638], [123, 182, 511], [123, 185, 511], [123, 188, 487], [123, 189, 487], [123, 192, 638], [123, 195, 511], [123, 197, 228], [123, 200, 571], [123, 201, 487], [123, 202, 487], [123, 203, 228], [123, 210, 157], [123, 214, 511], [123, 215, 99], [123, 216, 638], [123, 224, 511], [123, 226, 511], [123, 228, 99], [123, 231, 511], [123, 234, 638], [123, 235, 511], [123, 236, 511], [123, 239, 638], [123, 241, 99], [123, 242, 157], [123, 243, 638], [123, 248, 487], [123, 249, 638], [123, 250, 511], [123, 251, 638], [123, 252, 638], [123, 253, 638], [123, 255, 487], [123, 256, 511], [123, 260, 638], [123, 262, 511], [123, 266, 638], [123, 267, 511], [123, 280, 638], [123, 282, 487], [123, 285, 620], [123, 290, 511], [123, 293, 511], [123, 294, 511], [123, 296, 571], [123, 298, 571], [123, 299, 638], [123, 351, 99], [123, 352, 638], [123, 353, 571], [123, 354, 511], [123, 357, 571], [123, 359, 99], [123, 362, 511], [123, 363, 638], [123, 368, 99], [123, 381, 620], [123, 383, 571], [123, 386, 571], [123, 395, 638], [123, 399, 511], [123, 403, 487], [123, 409, 571], [123, 424, 571], [123, 425, 571], [123, 426, 571], [123, 428, 638], [123, 429, 638], [123, 430, 638], [123, 431, 638], [123, 432, 638], [123, 433, 638], [123, 434, 638], [123, 435, 638], [123, 443, 571], [123, 448, 571], [123, 469, 511], [123, 470, 99], [123, 475, 620], [123, 481, 487], [123, 494, 638], [123, 502, 511], [123, 527, 487], [123, 528, 487], [123, 530, 638], [123, 536, 620], [123, 539, 99], [123, 545, 99], [123, 548, 228], [123, 553, 511], [123, 555, 571], [123, 556, 228], [123, 559, 511], [123, 561, 571], [123, 569, 620], [123, 574, 638], [123, 586, 511], [123, 590, 620], [123, 592, 638], [123, 596, 99], [123, 597, 487], [123, 598, 487], [123, 600, 638], [123, 603, 571], [123, 604, 487], [123, 612, 638], [123, 621, 638], [123, 622, 638], [123, 625, 638], [123, 626, 638], [123, 628, 638], [123, 629, 487], [123, 631, 638], [123, 635, 638], [123, 641, 638], [123, 642, 487], [123, 644, 157], [123, 649, 638], [123, 712, 571], [124, 138, 409], [124, 168, 409], [124, 200, 409], [124, 218, 508], [124, 296, 409], [124, 298, 409], [124, 353, 409], [124, 357, 409], [124, 425, 409], [124, 448, 409], [124, 545, 409], [124, 555, 409], [124, 561, 409], [124, 568, 508], [124, 570, 508], [124, 573, 508], [124, 603, 409], [124, 712, 409], [125, 133, 467], [125, 142, 467], [125, 154, 467], [125, 157, 467], [125, 165, 465], [125, 168, 467], [125, 172, 467], [125, 176, 467], [125, 177, 520], [125, 193, 520], [125, 210, 467], [125, 214, 467], [125, 215, 467], [125, 242, 467], [125, 244, 467], [125, 272, 467], [125, 291, 467], [125, 299, 495], [125, 325, 672], [125, 357, 467], [125, 390, 467], [125, 407, 467], [125, 409, 467], [125, 417, 467], [125, 449, 520], [125, 473, 467], [125, 503, 520], [125, 518, 520], [125, 519, 467], [125, 555, 467], [125, 593, 520], [125, 644, 467], [125, 649, 495], [125, 683, 672], [125, 714, 467], [127, 128, 72], [127, 133, 15], [127, 138, 11], [127, 142, 15], [127, 154, 15], [127, 157, 15], [127, 165, 33], [127, 168, 15], [127, 172, 15], [127, 176, 15], [127, 200, 11], [127, 210, 15], [127, 214, 15], [127, 215, 15], [127, 242, 15], [127, 244, 15], [127, 264, 551], [127, 272, 15], [127, 291, 15], [127, 296, 11], [127, 298, 11], [127, 353, 11], [127, 357, 15], [127, 395, 551], [127, 409, 473], [127, 417, 15], [127, 425, 11], [127, 433, 551], [127, 448, 11], [127, 519, 15], [127, 532, 551], [127, 545, 11], [127, 555, 15], [127, 561, 11], [127, 603, 11], [127, 644, 15], [128, 130, 582], [128, 132, 470], [128, 134, 582], [128, 135, 470], [128, 139, 470], [128, 146, 470], [128, 147, 633], [128, 153, 470], [128, 154, 470], [128, 155, 483], [128, 157, 638], [128, 158, 638], [128, 159, 483], [128, 163, 483], [128, 167, 531], [128, 170, 582], [128, 177, 449], [128, 180, 638], [128, 187, 483], [128, 188, 627], [128, 189, 627], [128, 191, 462], [128, 192, 582], [128, 193, 449], [128, 197, 470], [128, 198, 582], [128, 201, 627], [128, 202, 627], [128, 203, 470], [128, 208, 582], [128, 211, 462], [128, 212, 483], [128, 215, 470], [128, 228, 470], [128, 229, 582], [128, 237, 531], [128, 238, 638], [128, 241, 470], [128, 244, 531], [128, 247, 626], [128, 248, 627], [128, 251, 626], [128, 252, 483], [128, 255, 627], [128, 257, 531], [128, 260, 582], [128, 263, 531], [128, 264, 582], [128, 273, 638], [128, 274, 638], [128, 276, 582], [128, 277, 633], [128, 282, 627], [128, 299, 495], [128, 325, 672], [128, 359, 470], [128, 366, 531], [128, 384, 483], [128, 387, 149], [128, 395, 582], [128, 396, 582], [128, 403, 627], [128, 404, 483], [128, 425, 458], [128, 426, 531], [128, 429, 582], [128, 436, 626], [128, 448, 458], [128, 453, 531], [128, 454, 531], [128, 455, 531], [128, 456, 531], [128, 457, 531], [128, 459, 462], [128, 460, 462], [128, 461, 462], [128, 462, 458], [128, 463, 462], [128, 481, 627], [128, 487, 627], [128, 488, 638], [128, 489, 638], [128, 492, 582], [128, 496, 483], [128, 503, 449], [128, 505, 531], [128, 510, 638], [128, 511, 638], [128, 515, 531], [128, 516, 531], [128, 517, 531], [128, 527, 627], [128, 528, 627], [128, 537, 462], [128, 539, 470], [128, 540, 582], [128, 541, 483], [128, 546, 626], [128, 547, 638], [128, 548, 470], [128, 556, 470], [128, 558, 531], [128, 567, 638], [128, 575, 627], [128, 579, 638], [128, 584, 582], [128, 587, 483], [128, 588, 638], [128, 589, 638], [128, 591, 531], [128, 592, 582], [128, 597, 627], [128, 598, 627], [128, 601, 582], [128, 604, 627], [128, 607, 483], [128, 608, 582], [128, 610, 462], [128, 616, 582], [128, 620, 638], [128, 623, 531], [128, 629, 627], [128, 632, 531], [128, 633, 582], [128, 637, 638], [128, 642, 627], [128, 649, 495], [128, 683, 672], [129, 130, 582], [129, 132, 470], [129, 134, 582], [129, 135, 470], [129, 138, 10], [129, 139, 470], [129, 146, 470], [129, 153, 470], [129, 154, 470], [129, 157, 638], [129, 158, 638], [129, 167, 531], [129, 170, 582], [129, 177, 449], [129, 180, 638], [129, 188, 627], [129, 189, 627], [129, 191, 462], [129, 192, 582], [129, 193, 449], [129, 197, 470], [129, 198, 582], [129, 200, 10], [129, 201, 627], [129, 202, 627], [129, 203, 470], [129, 208, 582], [129, 211, 462], [129, 215, 470], [129, 228, 470], [129, 229, 582], [129, 237, 531], [129, 238, 638], [129, 241, 470], [129, 244, 531], [129, 247, 431], [129, 248, 627], [129, 251, 626], [129, 255, 627], [129, 257, 531], [129, 260, 582], [129, 263, 531], [129, 264, 551], [129, 273, 638], [129, 274, 638], [129, 276, 582], [129, 282, 627], [129, 283, 643], [129, 296, 10], [129, 298, 10], [129, 359, 470], [129, 366, 531], [129, 387, 149], [129, 394, 643], [129, 395, 551], [129, 396, 582], [129, 403, 627], [129, 406, 643], [129, 410, 643], [129, 411, 643], [129, 412, 643], [129, 414, 643], [129, 416, 643], [129, 417, 643], [129, 418, 643], [129, 420, 643], [129, 421, 643], [129, 422, 643], [129, 425, 458], [129, 426, 531], [129, 429, 582], [129, 433, 551], [129, 436, 431], [129, 448, 458], [129, 453, 531], [129, 454, 531], [129, 455, 531], [129, 456, 531], [129, 457, 531], [129, 459, 462], [129, 460, 462], [129, 461, 462], [129, 462, 458], [129, 463, 462], [129, 481, 627], [129, 487, 627], [129, 488, 638], [129, 489, 638], [129, 492, 582], [129, 503, 449], [129, 505, 531], [129, 510, 638], [129, 511, 638], [129, 514, 643], [129, 515, 531], [129, 516, 531], [129, 517, 531], [129, 527, 627], [129, 528, 627], [129, 532, 551], [129, 537, 462], [129, 539, 470], [129, 540, 582], [129, 544, 643], [129, 546, 626], [129, 547, 638], [129, 548, 470], [129, 556, 470], [129, 558, 531], [129, 561, 10], [129, 567, 638], [129, 575, 627], [129, 579, 638], [129, 580, 643], [129, 584, 582], [129, 585, 643], [129, 588, 638], [129, 589, 638], [129, 591, 531], [129, 592, 582], [129, 597, 627], [129, 598, 627], [129, 601, 582], [129, 603, 10], [129, 604, 627], [129, 608, 582], [129, 610, 462], [129, 616, 582], [129, 620, 638], [129, 623, 531], [129, 629, 627], [129, 632, 531], [129, 633, 582], [129, 637, 638], [129, 642, 627], [130, 180, 582], [130, 192, 582], [130, 216, 582], [130, 234, 582], [130, 239, 582], [130, 243, 582], [130, 249, 582], [130, 251, 582], [130, 252, 582], [130, 253, 582], [130, 260, 582], [130, 264, 2], [130, 266, 582], [130, 280, 582], [130, 299, 495], [130, 352, 582], [130, 363, 582], [130, 395, 2], [130, 428, 582], [130, 429, 582], [130, 430, 582], [130, 431, 582], [130, 432, 582], [130, 433, 582], [130, 434, 582], [130, 435, 582], [130, 494, 582], [130, 530, 582], [130, 574, 582], [130, 592, 582], [130, 600, 582], [130, 612, 582], [130, 621, 582], [130, 622, 582], [130, 625, 582], [130, 626, 582], [130, 628, 582], [130, 631, 582], [130, 635, 582], [130, 641, 582], [130, 649, 495], [131, 138, 73], [131, 168, 73], [131, 200, 73], [131, 275, 639], [131, 296, 73], [131, 298, 73], [131, 353, 73], [131, 357, 73], [131, 425, 73], [131, 448, 73], [131, 545, 73], [131, 555, 73], [131, 561, 73], [131, 603, 73], [132, 138, 97], [132, 142, 470], [132, 143, 470], [132, 144, 470], [132, 145, 470], [132, 147, 96], [132, 151, 96], [132, 156, 96], [132, 157, 99], [132, 158, 99], [132, 160, 96], [132, 161, 96], [132, 165, 96], [132, 166, 96], [132, 168, 97], [132, 172, 96], [132, 174, 470], [132, 179, 470], [132, 180, 99], [132, 182, 96], [132, 183, 470], [132, 184, 470], [132, 185, 96], [132, 190, 470], [132, 195, 96], [132, 200, 97], [132, 213, 470], [132, 214, 96], [132, 216, 470], [132, 220, 470], [132, 224, 96], [132, 225, 96], [132, 226, 96], [132, 231, 96], [132, 235, 96], [132, 236, 96], [132, 238, 99], [132, 239, 96], [132, 250, 96], [132, 253, 470], [132, 256, 96], [132, 259, 470], [132, 262, 96], [132, 266, 96], [132, 267, 96], [132, 268, 470], [132, 273, 99], [132, 274, 99], [132, 280, 96], [132, 284, 470], [132, 290, 96], [132, 293, 96], [132, 294, 96], [132, 296, 97], [132, 298, 97], [132, 299, 96], [132, 352, 96], [132, 353, 97], [132, 354, 96], [132, 357, 545], [132, 362, 96], [132, 387, 470], [132, 399, 96], [132, 409, 39], [132, 424, 39], [132, 425, 545], [132, 428, 470], [132, 448, 545], [132, 469, 96], [132, 486, 470], [132, 488, 99], [132, 489, 99], [132, 502, 96], [132, 510, 99], [132, 511, 99], [132, 530, 470], [132, 545, 39], [132, 547, 99], [132, 553, 96], [132, 555, 39], [132, 559, 96], [132, 561, 97], [132, 567, 99], [132, 574, 470], [132, 579, 99], [132, 586, 96], [132, 588, 99], [132, 589, 99], [132, 603, 97], [132, 612, 470], [132, 620, 99], [132, 628, 470], [132, 635, 96], [132, 637, 99], [132, 641, 96], [132, 649, 96], [132, 712, 39], [133, 138, 15], [133, 147, 15], [133, 151, 15], [133, 156, 15], [133, 160, 15], [133, 161, 15], [133, 165, 15], [133, 166, 15], [133, 172, 15], [133, 177, 593], [133, 182, 15], [133, 185, 15], [133, 186, 272], [133, 188, 529], [133, 189, 529], [133, 193, 593], [133, 195, 15], [133, 201, 529], [133, 202, 529], [133, 207, 272], [133, 214, 15], [133, 224, 15], [133, 225, 15], [133, 226, 15], [133, 231, 15], [133, 234, 15], [133, 235, 15], [133, 236, 15], [133, 239, 15], [133, 248, 529], [133, 250, 15], [133, 255, 529], [133, 256, 15], [133, 262, 15], [133, 266, 15], [133, 267, 15], [133, 272, 467], [133, 280, 15], [133, 282, 529], [133, 290, 15], [133, 293, 15], [133, 294, 15], [133, 299, 15], [133, 300, 272], [133, 352, 15], [133, 354, 15], [133, 362, 15], [133, 369, 15], [133, 376, 473], [133, 389, 473], [133, 399, 15], [133, 403, 529], [133, 434, 15], [133, 449, 593], [133, 464, 467], [133, 465, 467], [133, 466, 467], [133, 468, 272], [133, 469, 15], [133, 481, 529], [133, 483, 529], [133, 487, 529], [133, 491, 467], [133, 502, 15], [133, 503, 593], [133, 521, 467], [133, 522, 467], [133, 527, 529], [133, 528, 529], [133, 538, 272], [133, 552, 272], [133, 553, 15], [133, 554, 15], [133, 559, 15], [133, 575, 529], [133, 577, 467], [133, 581, 467], [133, 586, 15], [133, 595, 467], [133, 597, 529], [133, 598, 529], [133, 604, 529], [133, 621, 15], [133, 629, 529], [133, 635, 15], [133, 636, 467], [133, 641, 15], [133, 642, 529], [133, 649, 15], [134, 180, 582], [134, 192, 582], [134, 216, 582], [134, 234, 582], [134, 239, 582], [134, 243, 582], [134, 249, 582], [134, 251, 582], [134, 252, 582], [134, 253, 582], [134, 260, 582], [134, 264, 2], [134, 266, 582], [134, 280, 582], [134, 299, 495], [134, 352, 582], [134, 363, 582], [134, 395, 2], [134, 428, 582], [134, 429, 582], [134, 430, 582], [134, 431, 582], [134, 432, 582], [134, 433, 582], [134, 434, 582], [134, 435, 582], [134, 494, 582], [134, 530, 582], [134, 574, 582], [134, 592, 582], [134, 600, 582], [134, 612, 582], [134, 621, 582], [134, 622, 582], [134, 625, 582], [134, 626, 582], [134, 628, 582], [134, 631, 582], [134, 635, 582], [134, 641, 582], [134, 649, 495], [135, 138, 97], [135, 142, 470], [135, 143, 470], [135, 144, 470], [135, 145, 470], [135, 147, 30], [135, 151, 96], [135, 154, 215], [135, 156, 30], [135, 157, 228], [135, 158, 228], [135, 160, 30], [135, 161, 30], [135, 165, 96], [135, 166, 30], [135, 167, 457], [135, 168, 97], [135, 172, 30], [135, 174, 470], [135, 176, 215], [135, 179, 470], [135, 180, 228], [135, 182, 30], [135, 183, 470], [135, 184, 470], [135, 185, 30], [135, 190, 470], [135, 195, 30], [135, 200, 97], [135, 210, 154], [135, 213, 470], [135, 214, 30], [135, 216, 470], [135, 220, 470], [135, 224, 30], [135, 225, 96], [135, 226, 30], [135, 231, 30], [135, 235, 30], [135, 236, 30], [135, 237, 457], [135, 238, 228], [135, 239, 30], [135, 242, 154], [135, 244, 457], [135, 247, 539], [135, 250, 30], [135, 253, 470], [135, 256, 96], [135, 257, 457], [135, 259, 470], [135, 262, 30], [135, 263, 457], [135, 266, 30], [135, 267, 30], [135, 268, 470], [135, 273, 228], [135, 274, 228], [135, 280, 30], [135, 282, 642], [135, 284, 470], [135, 290, 30], [135, 293, 30], [135, 294, 96], [135, 296, 97], [135, 298, 97], [135, 299, 96], [135, 352, 96], [135, 353, 97], [135, 354, 96], [135, 357, 545], [135, 362, 30], [135, 366, 457], [135, 387, 470], [135, 399, 30], [135, 409, 39], [135, 417, 215], [135, 424, 39], [135, 425, 545], [135, 428, 470], [135, 436, 539], [135, 448, 545], [135, 455, 457], [135, 469, 30], [135, 486, 470], [135, 488, 228], [135, 489, 99], [135, 502, 96], [135, 505, 457], [135, 510, 228], [135, 511, 99], [135, 515, 457], [135, 516, 457], [135, 530, 470], [135, 545, 39], [135, 547, 228], [135, 553, 96], [135, 555, 39], [135, 558, 457], [135, 559, 96], [135, 561, 97], [135, 567, 99], [135, 574, 470], [135, 579, 228], [135, 586, 30], [135, 588, 228], [135, 589, 228], [135, 591, 457], [135, 603, 97], [135, 612, 470], [135, 620, 99], [135, 628, 470], [135, 635, 30], [135, 637, 99], [135, 641, 96], [135, 644, 154], [135, 649, 96], [135, 712, 39], [136, 138, 10], [136, 180, 594], [136, 200, 10], [136, 264, 551], [136, 296, 10], [136, 298, 10], [136, 395, 551], [136, 433, 551], [136, 532, 551], [136, 561, 10], [136, 603, 10], [137, 138, 31], [137, 167, 23], [137, 180, 594], [137, 200, 31], [137, 280, 641], [137, 282, 642], [137, 292, 450], [137, 296, 31], [137, 298, 31], [137, 504, 567], [137, 561, 31], [137, 603, 31], [138, 138, 294], [138, 139, 97], [138, 140, 448], [138, 141, 31], [138, 142, 15], [138, 146, 97], [138, 147, 294], [138, 148, 10], [138, 149, 10], [138, 150, 73], [138, 151, 502], [138, 152, 448], [138, 153, 97], [138, 154, 97], [138, 156, 294], [138, 157, 15], [138, 158, 511], [138, 160, 294], [138, 161, 294], [138, 162, 31], [138, 164, 10], [138, 165, 11], [138, 166, 294], [138, 167, 426], [138, 168, 15], [138, 169, 10], [138, 172, 15], [138, 173, 10], [138, 175, 10], [138, 176, 15], [138, 177, 448], [138, 178, 10], [138, 179, 10], [138, 180, 511], [138, 182, 294], [138, 185, 294], [138, 187, 31], [138, 188, 64], [138, 189, 64], [138, 190, 10], [138, 191, 425], [138, 193, 448], [138, 194, 31], [138, 195, 294], [138, 196, 448], [138, 197, 97], [138, 199, 448], [138, 200, 294], [138, 201, 64], [138, 202, 64], [138, 203, 97], [138, 205, 448], [138, 206, 448], [138, 210, 15], [138, 211, 425], [138, 212, 31], [138, 214, 15], [138, 215, 97], [138, 218, 31], [138, 219, 31], [138, 220, 10], [138, 222, 31], [138, 224, 294], [138, 225, 11], [138, 226, 294], [138, 227, 448], [138, 228, 97], [138, 231, 294], [138, 232, 31], [138, 233, 10], [138, 234, 11], [138, 235, 294], [138, 236, 294], [138, 237, 426], [138, 238, 511], [138, 239, 294], [138, 240, 31], [138, 241, 97], [138, 242, 15], [138, 243, 448], [138, 244, 15], [138, 245, 31], [138, 246, 31], [138, 247, 546], [138, 248, 64], [138, 249, 448], [138, 250, 294], [138, 251, 546], [138, 253, 10], [138, 254, 31], [138, 255, 64], [138, 256, 502], [138, 257, 426], [138, 258, 448], [138, 259, 10], [138, 262, 294], [138, 263, 426], [138, 264, 41], [138, 265, 448], [138, 266, 294], [138, 267, 294], [138, 268, 10], [138, 269, 10], [138, 270, 448], [138, 271, 10], [138, 272, 15], [138, 273, 511], [138, 274, 511], [138, 275, 409], [138, 277, 31], [138, 279, 10], [138, 280, 294], [138, 282, 64], [138, 283, 413], [138, 286, 409], [138, 287, 31], [138, 288, 10], [138, 289, 448], [138, 290, 294], [138, 291, 15], [138, 292, 448], [138, 293, 294], [138, 294, 502], [138, 296, 294], [138, 297, 413], [138, 298, 294], [138, 299, 502], [138, 351, 97], [138, 352, 11], [138, 353, 11], [138, 354, 502], [138, 355, 409], [138, 357, 15], [138, 359, 97], [138, 361, 448], [138, 362, 294], [138, 366, 426], [138, 368, 545], [138, 369, 11], [138, 371, 613], [138, 384, 31], [138, 387, 10], [138, 388, 409], [138, 393, 448], [138, 394, 413], [138, 395, 41], [138, 398, 448], [138, 399, 294], [138, 402, 31], [138, 405, 413], [138, 406, 413], [138, 408, 409], [138, 409, 473], [138, 410, 413], [138, 411, 413], [138, 412, 413], [138, 413, 409], [138, 414, 413], [138, 416, 413], [138, 417, 15], [138, 418, 413], [138, 419, 409], [138, 420, 413], [138, 421, 413], [138, 422, 413], [138, 423, 409], [138, 425, 11], [138, 430, 448], [138, 431, 448], [138, 432, 448], [138, 435, 448], [138, 436, 546], [138, 438, 409], [138, 441, 409], [138, 444, 448], [138, 445, 448], [138, 446, 448], [138, 448, 11], [138, 449, 448], [138, 450, 448], [138, 451, 448], [138, 452, 448], [138, 454, 426], [138, 455, 426], [138, 456, 426], [138, 457, 426], [138, 458, 613], [138, 459, 425], [138, 460, 425], [138, 461, 425], [138, 462, 425], [138, 463, 425], [138, 469, 294], [138, 470, 97], [138, 474, 448], [138, 481, 64], [138, 484, 448], [138, 488, 511], [138, 489, 511], [138, 490, 31], [138, 497, 448], [138, 502, 11], [138, 503, 448], [138, 505, 426], [138, 508, 409], [138, 510, 511], [138, 511, 571], [138, 512, 413], [138, 513, 409], [138, 514, 413], [138, 515, 426], [138, 516, 426], [138, 517, 426], [138, 518, 448], [138, 519, 15], [138, 520, 443], [138, 524, 448], [138, 527, 64], [138, 530, 10], [138, 534, 31], [138, 537, 425], [138, 539, 97], [138, 544, 413], [138, 545, 11], [138, 547, 511], [138, 548, 97], [138, 549, 448], [138, 550, 448], [138, 553, 502], [138, 554, 11], [138, 555, 15], [138, 556, 97], [138, 557, 413], [138, 558, 426], [138, 559, 502], [138, 561, 502], [138, 563, 10], [138, 567, 511], [138, 574, 10], [138, 578, 10], [138, 579, 511], [138, 580, 413], [138, 583, 448], [138, 585, 413], [138, 586, 294], [138, 588, 511], [138, 589, 511], [138, 591, 426], [138, 593, 448], [138, 594, 571], [138, 596, 545], [138, 598, 64], [138, 599, 448], [138, 600, 10], [138, 602, 448], [138, 603, 294], [138, 604, 64], [138, 605, 448], [138, 606, 448], [138, 610, 425], [138, 611, 31], [138, 615, 448], [138, 620, 511], [138, 621, 11], [138, 623, 426], [138, 624, 73], [138, 625, 73], [138, 628, 10], [138, 629, 64], [138, 632, 426], [138, 634, 448], [138, 635, 294], [138, 637, 571], [138, 638, 571], [138, 641, 11], [138, 642, 64], [138, 643, 413], [138, 644, 15], [138, 646, 448], [138, 647, 448], [138, 648, 409], [138, 649, 11], [138, 719, 39], [139, 142, 470], [139, 143, 470], [139, 144, 470], [139, 145, 470], [139, 147, 30], [139, 151, 96], [139, 154, 215], [139, 156, 30], [139, 157, 228], [139, 158, 228], [139, 160, 30], [139, 161, 30], [139, 165, 96], [139, 166, 30], [139, 167, 457], [139, 168, 97], [139, 172, 30], [139, 174, 470], [139, 176, 215], [139, 179, 470], [139, 180, 228], [139, 182, 30], [139, 183, 470], [139, 184, 470], [139, 185, 30], [139, 190, 470], [139, 195, 30], [139, 200, 97], [139, 210, 215], [139, 213, 470], [139, 214, 30], [139, 216, 470], [139, 220, 470], [139, 224, 30], [139, 225, 96], [139, 226, 30], [139, 231, 30], [139, 235, 30], [139, 236, 30], [139, 237, 457], [139, 238, 228], [139, 239, 30], [139, 242, 215], [139, 244, 457], [139, 247, 539], [139, 250, 30], [139, 253, 470], [139, 256, 96], [139, 257, 457], [139, 259, 470], [139, 262, 30], [139, 263, 457], [139, 266, 30], [139, 267, 30], [139, 268, 470], [139, 273, 228], [139, 274, 228], [139, 280, 30], [139, 282, 642], [139, 284, 470], [139, 290, 30], [139, 293, 30], [139, 294, 96], [139, 296, 97], [139, 298, 97], [139, 299, 96], [139, 352, 96], [139, 353, 97], [139, 354, 96], [139, 357, 545], [139, 362, 30], [139, 366, 457], [139, 387, 470], [139, 399, 30], [139, 409, 39], [139, 417, 215], [139, 424, 39], [139, 425, 545], [139, 428, 470], [139, 436, 539], [139, 448, 545], [139, 455, 457], [139, 469, 30], [139, 486, 470], [139, 488, 228], [139, 489, 99], [139, 502, 96], [139, 505, 457], [139, 510, 228], [139, 511, 99], [139, 515, 457], [139, 516, 457], [139, 530, 470], [139, 545, 39], [139, 547, 228], [139, 553, 96], [139, 555, 39], [139, 558, 457], [139, 559, 96], [139, 561, 97], [139, 567, 99], [139, 574, 470], [139, 579, 228], [139, 586, 30], [139, 588, 228], [139, 589, 228], [139, 591, 457], [139, 603, 97], [139, 612, 470], [139, 620, 99], [139, 628, 470], [139, 635, 30], [139, 637, 99], [139, 641, 96], [139, 644, 215], [139, 649, 96], [139, 712, 39], [140, 168, 448], [140, 191, 460], [140, 200, 448], [140, 211, 460], [140, 275, 639], [140, 292, 647], [140, 296, 448], [140, 298, 448], [140, 353, 448], [140, 357, 73], [140, 425, 73], [140, 448, 73], [140, 450, 647], [140, 459, 460], [140, 461, 460], [140, 463, 460], [140, 537, 460], [140, 545, 73], [140, 555, 73], [140, 561, 448], [140, 603, 448], [140, 610, 460], [141, 147, 479], [141, 156, 479], [141, 161, 479], [141, 172, 479], [141, 182, 479], [141, 185, 479], [141, 200, 31], [141, 224, 479], [141, 280, 641], [141, 282, 642], [141, 296, 31], [141, 298, 31], [141, 362, 479], [141, 399, 479], [141, 469, 479], [141, 480, 533], [141, 561, 31], [141, 586, 479], [141, 603, 31], [141, 635, 479], [142, 146, 470], [142, 147, 133], [142, 151, 15], [142, 153, 470], [142, 154, 470], [142, 156, 133], [142, 160, 133], [142, 161, 133], [142, 165, 15], [142, 166, 133], [142, 172, 133], [142, 177, 449], [142, 182, 133], [142, 185, 133], [142, 186, 272], [142, 188, 529], [142, 189, 529], [142, 191, 462], [142, 193, 449], [142, 195, 133], [142, 197, 470], [142, 201, 529], [142, 202, 529], [142, 203, 470], [142, 207, 272], [142, 211, 462], [142, 214, 133], [142, 215, 470], [142, 224, 133], [142, 225, 15], [142, 226, 133], [142, 228, 470], [142, 231, 133], [142, 234, 15], [142, 235, 133], [142, 236, 133], [142, 239, 133], [142, 241, 470], [142, 248, 529], [142, 250, 133], [142, 255, 529], [142, 256, 15], [142, 262, 133], [142, 266, 133], [142, 267, 133], [142, 272, 467], [142, 280, 133], [142, 282, 529], [142, 290, 15], [142, 293, 15], [142, 294, 15], [142, 299, 15], [142, 300, 272], [142, 352, 15], [142, 354, 15], [142, 359, 470], [142, 362, 133], [142, 369, 15], [142, 376, 473], [142, 387, 149], [142, 389, 473], [142, 399, 133], [142, 403, 529], [142, 425, 458], [142, 434, 15], [142, 448, 458], [142, 449, 593], [142, 459, 462], [142, 460, 462], [142, 461, 462], [142, 462, 458], [142, 463, 462], [142, 464, 467], [142, 465, 467], [142, 466, 467], [142, 468, 272], [142, 469, 133], [142, 481, 529], [142, 483, 529], [142, 487, 529], [142, 491, 467], [142, 502, 15], [142, 503, 449], [142, 521, 467], [142, 522, 467], [142, 527, 529], [142, 528, 529], [142, 537, 462], [142, 538, 272], [142, 539, 470], [142, 548, 470], [142, 552, 272], [142, 553, 15], [142, 554, 15], [142, 556, 470], [142, 559, 15], [142, 575, 529], [142, 577, 467], [142, 581, 467], [142, 586, 133], [142, 595, 467], [142, 597, 529], [142, 598, 529], [142, 604, 529], [142, 610, 462], [142, 621, 15], [142, 629, 529], [142, 635, 133], [142, 636, 467], [142, 641, 15], [142, 642, 529], [142, 649, 15], [143, 146, 470], [143, 153, 470], [143, 154, 470], [143, 177, 449], [143, 191, 462], [143, 193, 449], [143, 197, 470], [143, 203, 470], [143, 211, 462], [143, 215, 470], [143, 228, 470], [143, 241, 470], [143, 359, 470], [143, 387, 149], [143, 425, 458], [143, 448, 458], [143, 459, 462], [143, 460, 462], [143, 461, 462], [143, 462, 458], [143, 463, 462], [143, 503, 449], [143, 537, 462], [143, 539, 470], [143, 548, 470], [143, 556, 470], [143, 610, 462], [144, 146, 470], [144, 153, 470], [144, 154, 470], [144, 177, 449], [144, 191, 462], [144, 193, 449], [144, 197, 470], [144, 203, 470], [144, 211, 462], [144, 215, 470], [144, 228, 470], [144, 241, 470], [144, 359, 470], [144, 387, 149], [144, 425, 458], [144, 448, 458], [144, 459, 462], [144, 460, 462], [144, 461, 462], [144, 462, 458], [144, 463, 462], [144, 503, 449], [144, 537, 462], [144, 539, 470], [144, 548, 470], [144, 556, 470], [144, 610, 462], [145, 146, 470], [145, 153, 470], [145, 154, 470], [145, 177, 449], [145, 191, 462], [145, 193, 449], [145, 197, 470], [145, 203, 470], [145, 211, 462], [145, 215, 470], [145, 228, 470], [145, 241, 470], [145, 359, 470], [145, 387, 149], [145, 425, 458], [145, 448, 458], [145, 459, 462], [145, 460, 462], [145, 461, 462], [145, 462, 458], [145, 463, 462], [145, 503, 449], [145, 537, 462], [145, 539, 470], [145, 548, 470], [145, 556, 470], [145, 610, 462], [146, 147, 30], [146, 151, 96], [146, 154, 215], [146, 156, 30], [146, 157, 228], [146, 158, 228], [146, 160, 30], [146, 161, 30], [146, 165, 96], [146, 166, 30], [146, 167, 457], [146, 168, 97], [146, 172, 30], [146, 174, 470], [146, 176, 215], [146, 179, 470], [146, 180, 228], [146, 182, 30], [146, 183, 470], [146, 184, 470], [146, 185, 30], [146, 190, 470], [146, 195, 30], [146, 200, 97], [146, 210, 215], [146, 213, 470], [146, 214, 30], [146, 216, 470], [146, 220, 470], [146, 224, 30], [146, 225, 96], [146, 226, 30], [146, 231, 30], [146, 235, 30], [146, 236, 30], [146, 237, 457], [146, 238, 228], [146, 239, 30], [146, 242, 215], [146, 244, 457], [146, 247, 539], [146, 250, 30], [146, 253, 470], [146, 256, 96], [146, 257, 457], [146, 259, 470], [146, 262, 30], [146, 263, 457], [146, 264, 551], [146, 266, 30], [146, 267, 30], [146, 268, 470], [146, 273, 228], [146, 274, 228], [146, 280, 30], [146, 284, 470], [146, 290, 30], [146, 293, 30], [146, 294, 96], [146, 296, 97], [146, 298, 97], [146, 299, 96], [146, 352, 96], [146, 353, 97], [146, 354, 96], [146, 357, 545], [146, 362, 30], [146, 366, 457], [146, 387, 470], [146, 395, 551], [146, 399, 30], [146, 409, 39], [146, 417, 215], [146, 424, 39], [146, 425, 545], [146, 428, 470], [146, 433, 551], [146, 436, 539], [146, 448, 545], [146, 455, 457], [146, 469, 30], [146, 486, 470], [146, 488, 228], [146, 489, 99], [146, 502, 96], [146, 505, 457], [146, 510, 228], [146, 511, 99], [146, 515, 457], [146, 516, 457], [146, 530, 470], [146, 532, 551], [146, 545, 39], [146, 547, 228], [146, 553, 96], [146, 555, 39], [146, 558, 457], [146, 559, 96], [146, 561, 97], [146, 567, 99], [146, 574, 470], [146, 579, 228], [146, 586, 30], [146, 588, 228], [146, 589, 228], [146, 591, 457], [146, 603, 97], [146, 612, 470], [146, 620, 99], [146, 628, 470], [146, 635, 30], [146, 637, 99], [146, 641, 96], [146, 644, 215], [146, 649, 96], [146, 712, 39], [147, 153, 30], [147, 154, 30], [147, 157, 133], [147, 158, 511], [147, 165, 33], [147, 167, 456], [147, 168, 15], [147, 172, 133], [147, 175, 633], [147, 176, 133], [147, 180, 511], [147, 188, 64], [147, 189, 64], [147, 197, 30], [147, 198, 633], [147, 200, 138], [147, 201, 64], [147, 202, 64], [147, 203, 30], [147, 208, 633], [147, 209, 479], [147, 210, 133], [147, 214, 133], [147, 215, 30], [147, 221, 479], [147, 228, 30], [147, 229, 633], [147, 237, 456], [147, 238, 511], [147, 241, 96], [147, 242, 133], [147, 244, 133], [147, 247, 546], [147, 248, 64], [147, 251, 546], [147, 253, 633], [147, 255, 64], [147, 257, 456], [147, 260, 633], [147, 263, 456], [147, 264, 41], [147, 272, 15], [147, 273, 511], [147, 274, 511], [147, 278, 479], [147, 282, 64], [147, 283, 413], [147, 291, 15], [147, 296, 138], [147, 297, 413], [147, 298, 138], [147, 351, 96], [147, 353, 11], [147, 357, 15], [147, 359, 30], [147, 366, 456], [147, 394, 413], [147, 395, 41], [147, 397, 479], [147, 405, 413], [147, 406, 413], [147, 409, 473], [147, 410, 413], [147, 411, 413], [147, 412, 413], [147, 414, 413], [147, 416, 413], [147, 417, 133], [147, 418, 413], [147, 420, 413], [147, 421, 413], [147, 422, 413], [147, 425, 11], [147, 436, 546], [147, 448, 11], [147, 455, 456], [147, 457, 456], [147, 470, 96], [147, 476, 479], [147, 481, 64], [147, 485, 479], [147, 488, 511], [147, 489, 511], [147, 499, 479], [147, 501, 479], [147, 505, 456], [147, 506, 479], [147, 510, 511], [147, 512, 413], [147, 514, 413], [147, 515, 456], [147, 516, 456], [147, 519, 15], [147, 527, 64], [147, 539, 30], [147, 540, 633], [147, 544, 413], [147, 545, 11], [147, 547, 511], [147, 548, 30], [147, 555, 15], [147, 556, 30], [147, 557, 413], [147, 558, 456], [147, 561, 502], [147, 562, 479], [147, 567, 511], [147, 579, 511], [147, 580, 413], [147, 585, 413], [147, 588, 511], [147, 589, 511], [147, 591, 456], [147, 598, 64], [147, 601, 633], [147, 603, 294], [147, 604, 64], [147, 608, 633], [147, 609, 479], [147, 616, 633], [147, 620, 511], [147, 623, 456], [147, 628, 633], [147, 629, 64], [147, 642, 64], [147, 643, 413], [147, 644, 133], [148, 180, 594], [148, 200, 10], [148, 264, 551], [148, 280, 641], [148, 282, 642], [148, 292, 450], [148, 296, 10], [148, 298, 10], [148, 395, 551], [148, 433, 551], [148, 504, 567], [148, 532, 551], [148, 561, 10], [148, 603, 10], [149, 180, 594], [149, 200, 10], [149, 264, 551], [149, 296, 10], [149, 298, 10], [149, 395, 551], [149, 433, 551], [149, 532, 551], [149, 561, 10], [149, 603, 10], [150, 168, 73], [150, 200, 73], [150, 275, 639], [150, 296, 73], [150, 298, 73], [150, 353, 73], [150, 357, 73], [150, 425, 73], [150, 448, 73], [150, 545, 73], [150, 555, 73], [150, 561, 73], [150, 603, 73], [151, 153, 96], [151, 154, 96], [151, 157, 15], [151, 158, 511], [151, 165, 33], [151, 167, 456], [151, 168, 15], [151, 172, 15], [151, 176, 15], [151, 180, 511], [151, 188, 64], [151, 189, 64], [151, 197, 96], [151, 200, 502], [151, 201, 64], [151, 202, 64], [151, 203, 96], [151, 210, 15], [151, 214, 15], [151, 215, 96], [151, 228, 96], [151, 237, 456], [151, 238, 511], [151, 241, 96], [151, 242, 15], [151, 244, 15], [151, 247, 546], [151, 248, 64], [151, 251, 546], [151, 255, 64], [151, 257, 456], [151, 263, 456], [151, 264, 41], [151, 272, 15], [151, 273, 511], [151, 274, 511], [151, 275, 639], [151, 282, 64], [151, 283, 413], [151, 291, 15], [151, 296, 502], [151, 297, 413], [151, 298, 502], [151, 351, 96], [151, 353, 11], [151, 357, 15], [151, 359, 96], [151, 366, 456], [151, 394, 413], [151, 395, 41], [151, 405, 413], [151, 406, 413], [151, 409, 473], [151, 410, 413], [151, 411, 413], [151, 412, 413], [151, 414, 413], [151, 416, 413], [151, 417, 15], [151, 418, 413], [151, 420, 413], [151, 421, 413], [151, 422, 413], [151, 425, 11], [151, 436, 546], [151, 448, 11], [151, 455, 456], [151, 457, 456], [151, 470, 96], [151, 481, 64], [151, 488, 511], [151, 489, 511], [151, 505, 456], [151, 510, 511], [151, 512, 413], [151, 514, 413], [151, 515, 456], [151, 516, 456], [151, 519, 15], [151, 527, 64], [151, 539, 96], [151, 544, 413], [151, 545, 11], [151, 547, 511], [151, 548, 96], [151, 555, 15], [151, 556, 96], [151, 557, 413], [151, 558, 456], [151, 561, 502], [151, 567, 511], [151, 579, 511], [151, 580, 413], [151, 585, 413], [151, 588, 511], [151, 589, 511], [151, 591, 456], [151, 598, 64], [151, 603, 502], [151, 604, 64], [151, 620, 511], [151, 623, 456], [151, 629, 64], [151, 642, 64], [151, 643, 413], [151, 644, 15], [152, 168, 448], [152, 191, 460], [152, 200, 448], [152, 211, 460], [152, 275, 639], [152, 280, 641], [152, 282, 642], [152, 292, 647], [152, 296, 448], [152, 298, 448], [152, 353, 448], [152, 357, 73], [152, 425, 73], [152, 448, 73], [152, 450, 647], [152, 459, 460], [152, 461, 460], [152, 463, 460], [152, 537, 460], [152, 545, 73], [152, 555, 73], [152, 561, 448], [152, 603, 448], [152, 610, 460], [153, 154, 215], [153, 156, 30], [153, 157, 228], [153, 158, 228], [153, 160, 30], [153, 161, 30], [153, 165, 96], [153, 166, 30], [153, 167, 457], [153, 168, 97], [153, 172, 30], [153, 174, 470], [153, 176, 215], [153, 179, 470], [153, 180, 228], [153, 182, 30], [153, 183, 470], [153, 184, 470], [153, 185, 30], [153, 190, 470], [153, 195, 30], [153, 200, 97], [153, 210, 215], [153, 213, 470], [153, 214, 30], [153, 216, 470], [153, 220, 470], [153, 224, 30], [153, 225, 96], [153, 226, 30], [153, 231, 30], [153, 235, 30], [153, 236, 30], [153, 237, 457], [153, 238, 228], [153, 239, 30], [153, 242, 215], [153, 244, 457], [153, 247, 539], [153, 250, 30], [153, 253, 470], [153, 256, 96], [153, 257, 457], [153, 259, 470], [153, 262, 30], [153, 263, 457], [153, 266, 30], [153, 267, 30], [153, 268, 470], [153, 273, 228], [153, 274, 228], [153, 280, 30], [153, 282, 642], [153, 284, 470], [153, 290, 30], [153, 293, 30], [153, 294, 96], [153, 296, 97], [153, 298, 97], [153, 299, 96], [153, 352, 96], [153, 353, 97], [153, 354, 96], [153, 357, 545], [153, 362, 30], [153, 366, 457], [153, 387, 470], [153, 399, 30], [153, 409, 39], [153, 417, 215], [153, 424, 39], [153, 425, 545], [153, 428, 470], [153, 436, 539], [153, 448, 545], [153, 455, 457], [153, 469, 30], [153, 486, 470], [153, 488, 228], [153, 489, 99], [153, 502, 96], [153, 505, 457], [153, 510, 228], [153, 511, 99], [153, 515, 457], [153, 516, 457], [153, 530, 470], [153, 545, 39], [153, 547, 228], [153, 553, 96], [153, 555, 39], [153, 558, 457], [153, 559, 96], [153, 561, 97], [153, 567, 99], [153, 574, 470], [153, 579, 228], [153, 586, 30], [153, 588, 228], [153, 589, 228], [153, 591, 457], [153, 603, 97], [153, 612, 470], [153, 620, 99], [153, 628, 470], [153, 635, 30], [153, 637, 99], [153, 641, 96], [153, 644, 215], [153, 649, 96], [153, 712, 39], [154, 154, 215], [154, 156, 30], [154, 157, 228], [154, 158, 228], [154, 160, 30], [154, 161, 30], [154, 165, 96], [154, 166, 30], [154, 167, 457], [154, 168, 97], [154, 172, 30], [154, 174, 470], [154, 176, 215], [154, 177, 593], [154, 179, 470], [154, 180, 228], [154, 182, 30], [154, 183, 470], [154, 184, 470], [154, 185, 30], [154, 186, 272], [154, 188, 529], [154, 189, 529], [154, 190, 470], [154, 193, 593], [154, 195, 30], [154, 197, 215], [154, 200, 97], [154, 201, 529], [154, 202, 529], [154, 203, 215], [154, 207, 272], [154, 210, 215], [154, 213, 470], [154, 214, 30], [154, 216, 470], [154, 220, 470], [154, 224, 30], [154, 225, 96], [154, 226, 30], [154, 231, 30], [154, 234, 15], [154, 235, 30], [154, 236, 30], [154, 237, 457], [154, 238, 228], [154, 239, 30], [154, 242, 215], [154, 244, 457], [154, 247, 539], [154, 248, 529], [154, 250, 30], [154, 253, 470], [154, 255, 529], [154, 256, 96], [154, 257, 457], [154, 259, 470], [154, 262, 30], [154, 263, 457], [154, 266, 30], [154, 267, 30], [154, 268, 470], [154, 272, 467], [154, 273, 228], [154, 274, 228], [154, 280, 30], [154, 282, 529], [154, 284, 470], [154, 290, 30], [154, 293, 30], [154, 294, 96], [154, 296, 97], [154, 298, 97], [154, 299, 96], [154, 300, 272], [154, 352, 96], [154, 353, 97], [154, 354, 96], [154, 357, 545], [154, 362, 30], [154, 366, 457], [154, 369, 15], [154, 376, 473], [154, 387, 470], [154, 389, 473], [154, 399, 30], [154, 403, 529], [154, 409, 39], [154, 417, 215], [154, 424, 39], [154, 425, 545], [154, 428, 470], [154, 434, 15], [154, 436, 539], [154, 448, 545], [154, 449, 593], [154, 455, 457], [154, 464, 467], [154, 465, 467], [154, 466, 467], [154, 468, 272], [154, 469, 30], [154, 481, 529], [154, 483, 529], [154, 486, 470], [154, 487, 529], [154, 488, 228], [154, 489, 99], [154, 491, 467], [154, 502, 96], [154, 503, 593], [154, 505, 457], [154, 510, 228], [154, 511, 99], [154, 515, 457], [154, 516, 457], [154, 521, 467], [154, 522, 467], [154, 527, 529], [154, 528, 529], [154, 530, 470], [154, 538, 272], [154, 545, 39], [154, 547, 228], [154, 548, 215], [154, 552, 272], [154, 553, 96], [154, 554, 15], [154, 555, 39], [154, 556, 215], [154, 558, 457], [154, 559, 96], [154, 561, 97], [154, 567, 99], [154, 574, 470], [154, 575, 529], [154, 577, 467], [154, 579, 228], [154, 581, 467], [154, 586, 30], [154, 588, 228], [154, 589, 228], [154, 591, 457], [154, 595, 467], [154, 597, 529], [154, 598, 529], [154, 603, 97], [154, 604, 529], [154, 612, 470], [154, 620, 99], [154, 621, 15], [154, 628, 470], [154, 629, 529], [154, 635, 30], [154, 636, 467], [154, 637, 99], [154, 641, 96], [154, 642, 529], [154, 644, 215], [154, 649, 96], [154, 712, 39], [155, 155, 587], [155, 159, 587], [155, 175, 483], [155, 177, 193], [155, 187, 587], [155, 188, 587], [155, 189, 587], [155, 191, 459], [155, 198, 483], [155, 201, 587], [155, 202, 587], [155, 208, 483], [155, 211, 459], [155, 212, 587], [155, 229, 483], [155, 230, 617], [155, 247, 404], [155, 248, 587], [155, 251, 404], [155, 252, 587], [155, 253, 483], [155, 255, 587], [155, 260, 483], [155, 264, 483], [155, 282, 587], [155, 384, 587], [155, 395, 483], [155, 396, 483], [155, 436, 404], [155, 439, 617], [155, 461, 459], [155, 463, 459], [155, 481, 587], [155, 494, 617], [155, 496, 587], [155, 503, 193], [155, 507, 617], [155, 527, 587], [155, 537, 459], [155, 540, 483], [155, 541, 587], [155, 542, 230], [155, 543, 230], [155, 546, 404], [155, 582, 483], [155, 598, 587], [155, 601, 483], [155, 604, 587], [155, 607, 587], [155, 608, 483], [155, 610, 459], [155, 616, 483], [155, 626, 404], [155, 628, 483], [155, 629, 587], [155, 631, 483], [155, 633, 483], [155, 642, 587], [156, 157, 133], [156, 158, 511], [156, 165, 33], [156, 167, 456], [156, 168, 15], [156, 172, 133], [156, 176, 133], [156, 180, 511], [156, 188, 64], [156, 189, 64], [156, 197, 30], [156, 200, 138], [156, 201, 64], [156, 202, 64], [156, 203, 30], [156, 209, 479], [156, 210, 133], [156, 214, 133], [156, 215, 30], [156, 221, 479], [156, 228, 30], [156, 237, 456], [156, 238, 511], [156, 241, 96], [156, 242, 133], [156, 244, 133], [156, 247, 546], [156, 248, 64], [156, 251, 546], [156, 255, 64], [156, 257, 456], [156, 263, 456], [156, 264, 41], [156, 272, 15], [156, 273, 511], [156, 274, 511], [156, 278, 479], [156, 282, 64], [156, 283, 413], [156, 291, 15], [156, 296, 138], [156, 297, 413], [156, 298, 138], [156, 351, 96], [156, 353, 11], [156, 357, 15], [156, 359, 30], [156, 366, 456], [156, 394, 413], [156, 395, 41], [156, 397, 479], [156, 405, 413], [156, 406, 413], [156, 409, 473], [156, 410, 413], [156, 411, 413], [156, 412, 413], [156, 414, 413], [156, 416, 413], [156, 417, 133], [156, 418, 413], [156, 420, 413], [156, 421, 413], [156, 422, 413], [156, 425, 11], [156, 436, 546], [156, 448, 11], [156, 455, 456], [156, 457, 456], [156, 470, 96], [156, 476, 479], [156, 481, 64], [156, 485, 479], [156, 488, 511], [156, 489, 511], [156, 499, 479], [156, 501, 479], [156, 505, 456], [156, 506, 479], [156, 510, 511], [156, 512, 413], [156, 514, 413], [156, 515, 456], [156, 516, 456], [156, 519, 15], [156, 527, 64], [156, 539, 30], [156, 544, 413], [156, 545, 11], [156, 547, 511], [156, 548, 30], [156, 555, 15], [156, 556, 30], [156, 557, 413], [156, 558, 456], [156, 561, 502], [156, 562, 479], [156, 567, 511], [156, 579, 511], [156, 580, 413], [156, 585, 413], [156, 588, 511], [156, 589, 511], [156, 591, 456], [156, 598, 64], [156, 603, 294], [156, 604, 64], [156, 609, 479], [156, 620, 511], [156, 623, 456], [156, 629, 64], [156, 642, 64], [156, 643, 413], [156, 644, 133], [157, 160, 133], [157, 161, 133], [157, 165, 15], [157, 166, 133], [157, 167, 244], [157, 168, 571], [157, 172, 133], [157, 177, 593], [157, 180, 638], [157, 182, 133], [157, 185, 133], [157, 186, 272], [157, 188, 529], [157, 189, 529], [157, 192, 638], [157, 193, 593], [157, 195, 133], [157, 197, 228], [157, 200, 571], [157, 201, 529], [157, 202, 529], [157, 203, 228], [157, 207, 272], [157, 214, 133], [157, 215, 99], [157, 216, 638], [157, 224, 133], [157, 225, 15], [157, 226, 133], [157, 228, 99], [157, 231, 133], [157, 234, 638], [157, 235, 133], [157, 236, 133], [157, 237, 244], [157, 239, 638], [157, 241, 99], [157, 243, 638], [157, 248, 529], [157, 249, 638], [157, 250, 133], [157, 251, 638], [157, 252, 638], [157, 253, 638], [157, 255, 529], [157, 256, 15], [157, 257, 244], [157, 260, 638], [157, 262, 133], [157, 263, 244], [157, 266, 638], [157, 267, 133], [157, 272, 467], [157, 280, 638], [157, 282, 529], [157, 285, 620], [157, 290, 15], [157, 293, 15], [157, 294, 15], [157, 296, 571], [157, 298, 571], [157, 299, 638], [157, 300, 272], [157, 351, 99], [157, 352, 638], [157, 353, 571], [157, 354, 15], [157, 357, 571], [157, 359, 99], [157, 362, 133], [157, 363, 638], [157, 366, 244], [157, 368, 99], [157, 369, 15], [157, 376, 473], [157, 381, 620], [157, 383, 571], [157, 386, 571], [157, 389, 473], [157, 395, 638], [157, 399, 133], [157, 403, 529], [157, 409, 571], [157, 424, 571], [157, 425, 571], [157, 426, 571], [157, 428, 638], [157, 429, 638], [157, 430, 638], [157, 431, 638], [157, 432, 638], [157, 433, 638], [157, 434, 638], [157, 435, 638], [157, 443, 571], [157, 448, 571], [157, 449, 593], [157, 464, 467], [157, 465, 467], [157, 466, 467], [157, 468, 272], [157, 469, 133], [157, 470, 99], [157, 475, 620], [157, 481, 529], [157, 483, 529], [157, 487, 529], [157, 491, 467], [157, 494, 638], [157, 502, 15], [157, 503, 593], [157, 505, 244], [157, 516, 244], [157, 521, 467], [157, 522, 467], [157, 527, 529], [157, 528, 529], [157, 530, 638], [157, 536, 620], [157, 538, 272], [157, 539, 99], [157, 545, 99], [157, 548, 228], [157, 552, 272], [157, 553, 15], [157, 554, 15], [157, 555, 571], [157, 556, 228], [157, 558, 244], [157, 559, 15], [157, 561, 571], [157, 569, 620], [157, 574, 638], [157, 575, 529], [157, 577, 467], [157, 581, 467], [157, 586, 133], [157, 590, 620], [157, 591, 244], [157, 592, 638], [157, 595, 467], [157, 596, 99], [157, 597, 529], [157, 598, 529], [157, 600, 638], [157, 603, 571], [157, 604, 529], [157, 612, 638], [157, 621, 638], [157, 622, 638], [157, 625, 638], [157, 626, 638], [157, 628, 638], [157, 629, 529], [157, 631, 638], [157, 635, 638], [157, 636, 467], [157, 641, 638], [157, 642, 529], [157, 649, 638], [157, 712, 571], [158, 160, 511], [158, 161, 511], [158, 166, 511], [158, 168, 571], [158, 172, 511], [158, 180, 638], [158, 182, 511], [158, 185, 511], [158, 188, 487], [158, 189, 487], [158, 192, 638], [158, 195, 511], [158, 197, 228], [158, 200, 571], [158, 201, 487], [158, 202, 487], [158, 203, 228], [158, 214, 511], [158, 215, 99], [158, 216, 638], [158, 224, 511], [158, 226, 511], [158, 228, 99], [158, 231, 511], [158, 234, 638], [158, 235, 511], [158, 236, 511], [158, 239, 638], [158, 241, 99], [158, 243, 638], [158, 248, 487], [158, 249, 638], [158, 250, 511], [158, 251, 638], [158, 252, 638], [158, 253, 638], [158, 255, 487], [158, 256, 511], [158, 260, 638], [158, 262, 511], [158, 266, 638], [158, 267, 511], [158, 280, 638], [158, 282, 487], [158, 285, 620], [158, 290, 511], [158, 293, 511], [158, 294, 511], [158, 296, 571], [158, 298, 571], [158, 299, 638], [158, 351, 99], [158, 352, 638], [158, 353, 571], [158, 354, 511], [158, 357, 571], [158, 359, 99], [158, 362, 511], [158, 363, 638], [158, 368, 99], [158, 381, 620], [158, 383, 571], [158, 386, 571], [158, 395, 638], [158, 399, 511], [158, 403, 487], [158, 409, 571], [158, 424, 571], [158, 425, 571], [158, 426, 571], [158, 428, 638], [158, 429, 638], [158, 430, 638], [158, 431, 638], [158, 432, 638], [158, 433, 638], [158, 434, 638], [158, 435, 638], [158, 443, 571], [158, 448, 571], [158, 469, 511], [158, 470, 99], [158, 475, 620], [158, 481, 487], [158, 494, 638], [158, 502, 511], [158, 527, 487], [158, 528, 487], [158, 530, 638], [158, 536, 620], [158, 539, 99], [158, 545, 99], [158, 548, 228], [158, 553, 511], [158, 555, 571], [158, 556, 228], [158, 559, 511], [158, 561, 571], [158, 569, 620], [158, 574, 638], [158, 586, 511], [158, 590, 620], [158, 592, 638], [158, 596, 99], [158, 597, 487], [158, 598, 487], [158, 600, 638], [158, 603, 571], [158, 604, 487], [158, 612, 638], [158, 621, 638], [158, 622, 638], [158, 625, 638], [158, 626, 638], [158, 628, 638], [158, 629, 487], [158, 631, 638], [158, 635, 638], [158, 641, 638], [158, 642, 487], [158, 649, 638], [158, 712, 571], [159, 175, 483], [159, 177, 193], [159, 189, 483], [159, 191, 459], [159, 198, 483], [159, 208, 483], [159, 211, 459], [159, 229, 483], [159, 230, 617], [159, 247, 404], [159, 251, 404], [159, 253, 483], [159, 260, 483], [159, 264, 483], [159, 395, 483], [159, 396, 483], [159, 436, 404], [159, 439, 617], [159, 461, 459], [159, 463, 459], [159, 494, 617], [159, 503, 193], [159, 507, 617], [159, 537, 459], [159, 540, 483], [159, 542, 230], [159, 543, 230], [159, 546, 404], [159, 582, 483], [159, 601, 483], [159, 608, 483], [159, 610, 459], [159, 616, 483], [159, 626, 404], [159, 628, 483], [159, 631, 483], [159, 633, 483], [160, 165, 33], [160, 167, 456], [160, 168, 15], [160, 172, 133], [160, 176, 133], [160, 180, 511], [160, 188, 64], [160, 189, 64], [160, 197, 30], [160, 200, 138], [160, 201, 64], [160, 202, 64], [160, 203, 30], [160, 210, 133], [160, 214, 133], [160, 215, 30], [160, 228, 30], [160, 237, 456], [160, 238, 511], [160, 241, 96], [160, 242, 133], [160, 244, 133], [160, 247, 546], [160, 248, 64], [160, 251, 546], [160, 255, 64], [160, 257, 456], [160, 263, 456], [160, 264, 41], [160, 272, 15], [160, 273, 511], [160, 274, 511], [160, 282, 64], [160, 283, 413], [160, 291, 15], [160, 296, 138], [160, 297, 413], [160, 298, 138], [160, 351, 96], [160, 353, 11], [160, 357, 15], [160, 359, 30], [160, 366, 456], [160, 394, 413], [160, 395, 41], [160, 405, 413], [160, 406, 413], [160, 409, 473], [160, 410, 413], [160, 411, 413], [160, 412, 413], [160, 414, 413], [160, 416, 413], [160, 417, 133], [160, 418, 413], [160, 420, 413], [160, 421, 413], [160, 422, 413], [160, 425, 11], [160, 436, 546], [160, 448, 11], [160, 455, 456], [160, 457, 456], [160, 470, 96], [160, 481, 64], [160, 488, 511], [160, 489, 511], [160, 505, 456], [160, 510, 511], [160, 512, 413], [160, 514, 413], [160, 515, 456], [160, 516, 456], [160, 519, 15], [160, 527, 64], [160, 539, 30], [160, 544, 413], [160, 545, 11], [160, 547, 511], [160, 548, 30], [160, 555, 15], [160, 556, 30], [160, 557, 413], [160, 558, 456], [160, 561, 502], [160, 567, 511], [160, 579, 511], [160, 580, 413], [160, 585, 413], [160, 588, 511], [160, 589, 511], [160, 591, 456], [160, 598, 64], [160, 603, 294], [160, 604, 64], [160, 620, 511], [160, 623, 456], [160, 629, 64], [160, 642, 64], [160, 643, 413], [160, 644, 133], [161, 165, 33], [161, 167, 456], [161, 168, 15], [161, 172, 133], [161, 176, 133], [161, 180, 511], [161, 188, 64], [161, 189, 64], [161, 197, 30], [161, 200, 138], [161, 201, 64], [161, 202, 64], [161, 203, 30], [161, 209, 479], [161, 210, 133], [161, 214, 133], [161, 215, 30], [161, 221, 479], [161, 228, 30], [161, 237, 456], [161, 238, 511], [161, 241, 96], [161, 242, 133], [161, 244, 133], [161, 247, 546], [161, 248, 64], [161, 251, 546], [161, 255, 64], [161, 257, 456], [161, 263, 456], [161, 264, 41], [161, 272, 15], [161, 273, 511], [161, 274, 511], [161, 278, 479], [161, 282, 64], [161, 283, 413], [161, 291, 15], [161, 296, 138], [161, 297, 413], [161, 298, 138], [161, 351, 96], [161, 353, 11], [161, 357, 15], [161, 359, 30], [161, 366, 456], [161, 394, 413], [161, 395, 41], [161, 397, 479], [161, 405, 413], [161, 406, 413], [161, 409, 473], [161, 410, 413], [161, 411, 413], [161, 412, 413], [161, 414, 413], [161, 416, 413], [161, 417, 133], [161, 418, 413], [161, 420, 413], [161, 421, 413], [161, 422, 413], [161, 425, 11], [161, 436, 546], [161, 448, 11], [161, 455, 456], [161, 457, 456], [161, 470, 96], [161, 476, 479], [161, 481, 64], [161, 485, 479], [161, 488, 511], [161, 489, 511], [161, 499, 479], [161, 501, 479], [161, 505, 456], [161, 506, 479], [161, 510, 511], [161, 512, 413], [161, 514, 413], [161, 515, 456], [161, 516, 456], [161, 519, 15], [161, 527, 64], [161, 539, 30], [161, 544, 413], [161, 545, 11], [161, 547, 511], [161, 548, 30], [161, 555, 15], [161, 556, 30], [161, 557, 413], [161, 558, 456], [161, 561, 502], [161, 562, 479], [161, 567, 511], [161, 579, 511], [161, 580, 413], [161, 585, 413], [161, 588, 511], [161, 589, 511], [161, 591, 456], [161, 598, 64], [161, 603, 294], [161, 604, 64], [161, 609, 479], [161, 620, 511], [161, 623, 456], [161, 629, 64], [161, 642, 64], [161, 643, 413], [161, 644, 133], [162, 180, 594], [162, 200, 31], [162, 280, 641], [162, 296, 31], [162, 298, 31], [162, 561, 31], [162, 603, 31], [163, 175, 483], [163, 189, 483], [163, 198, 483], [163, 208, 483], [163, 229, 483], [163, 230, 617], [163, 247, 404], [163, 251, 404], [163, 253, 483], [163, 260, 483], [163, 264, 483], [163, 325, 672], [163, 395, 483], [163, 396, 483], [163, 436, 404], [163, 439, 617], [163, 494, 617], [163, 507, 617], [163, 540, 483], [163, 542, 230], [163, 543, 230], [163, 546, 404], [163, 582, 483], [163, 601, 483], [163, 608, 483], [163, 616, 483], [163, 626, 404], [163, 628, 483], [163, 631, 483], [163, 633, 483], [163, 683, 672], [164, 180, 594], [164, 200, 10], [164, 264, 551], [164, 280, 641], [164, 296, 10], [164, 298, 10], [164, 395, 551], [164, 433, 551], [164, 532, 551], [164, 561, 10], [164, 603, 10], [165, 165, 33], [165, 166, 33], [165, 168, 15], [165, 172, 15], [165, 176, 15], [165, 182, 33], [165, 185, 33], [165, 186, 465], [165, 195, 33], [165, 197, 96], [165, 200, 11], [165, 203, 96], [165, 207, 465], [165, 210, 15], [165, 214, 15], [165, 215, 96], [165, 224, 33], [165, 225, 33], [165, 226, 33], [165, 228, 96], [165, 231, 33], [165, 234, 33], [165, 235, 33], [165, 236, 33], [165, 239, 33], [165, 241, 96], [165, 242, 15], [165, 244, 15], [165, 250, 33], [165, 256, 33], [165, 262, 33], [165, 266, 33], [165, 267, 33], [165, 272, 15], [165, 280, 33], [165, 283, 413], [165, 290, 33], [165, 291, 15], [165, 293, 33], [165, 294, 33], [165, 296, 11], [165, 297, 413], [165, 298, 11], [165, 299, 495], [165, 300, 465], [165, 351, 96], [165, 352, 33], [165, 353, 11], [165, 354, 33], [165, 357, 15], [165, 359, 96], [165, 362, 33], [165, 369, 33], [165, 376, 33], [165, 378, 33], [165, 389, 33], [165, 394, 413], [165, 399, 33], [165, 405, 413], [165, 406, 413], [165, 409, 473], [165, 410, 413], [165, 411, 413], [165, 412, 413], [165, 414, 413], [165, 416, 413], [165, 417, 15], [165, 418, 413], [165, 420, 413], [165, 421, 413], [165, 422, 413], [165, 425, 11], [165, 434, 33], [165, 448, 11], [165, 464, 465], [165, 466, 465], [165, 468, 465], [165, 469, 33], [165, 470, 96], [165, 491, 465], [165, 502, 33], [165, 512, 413], [165, 514, 413], [165, 519, 15], [165, 521, 465], [165, 522, 465], [165, 538, 465], [165, 539, 96], [165, 544, 413], [165, 545, 11], [165, 548, 96], [165, 552, 465], [165, 553, 33], [165, 554, 33], [165, 555, 15], [165, 556, 96], [165, 557, 413], [165, 559, 33], [165, 561, 11], [165, 572, 33], [165, 577, 465], [165, 580, 413], [165, 581, 465], [165, 585, 413], [165, 586, 33], [165, 595, 465], [165, 603, 11], [165, 618, 33], [165, 621, 33], [165, 635, 33], [165, 636, 465], [165, 641, 33], [165, 643, 413], [165, 644, 15], [165, 649, 495], [165, 701, 33], [165, 702, 33], [165, 704, 33], [166, 167, 456], [166, 168, 15], [166, 172, 133], [166, 176, 133], [166, 180, 511], [166, 188, 64], [166, 189, 64], [166, 197, 30], [166, 200, 138], [166, 201, 64], [166, 202, 64], [166, 203, 30], [166, 210, 133], [166, 214, 133], [166, 215, 30], [166, 228, 30], [166, 237, 456], [166, 238, 511], [166, 241, 96], [166, 242, 133], [166, 244, 133], [166, 247, 546], [166, 248, 64], [166, 251, 546], [166, 255, 64], [166, 257, 456], [166, 263, 456], [166, 264, 41], [166, 272, 15], [166, 273, 511], [166, 274, 511], [166, 282, 64], [166, 283, 413], [166, 291, 15], [166, 296, 138], [166, 297, 413], [166, 298, 138], [166, 351, 96], [166, 353, 11], [166, 357, 15], [166, 359, 30], [166, 366, 456], [166, 394, 413], [166, 395, 41], [166, 405, 413], [166, 406, 413], [166, 409, 473], [166, 410, 413], [166, 411, 413], [166, 412, 413], [166, 414, 413], [166, 416, 413], [166, 417, 133], [166, 418, 413], [166, 420, 413], [166, 421, 413], [166, 422, 413], [166, 425, 11], [166, 436, 546], [166, 448, 11], [166, 455, 456], [166, 457, 456], [166, 470, 96], [166, 481, 64], [166, 488, 511], [166, 489, 511], [166, 505, 456], [166, 510, 511], [166, 512, 413], [166, 514, 413], [166, 515, 456], [166, 516, 456], [166, 519, 15], [166, 527, 64], [166, 539, 30], [166, 544, 413], [166, 545, 11], [166, 547, 511], [166, 548, 30], [166, 555, 15], [166, 556, 30], [166, 557, 413], [166, 558, 456], [166, 561, 502], [166, 567, 511], [166, 579, 511], [166, 580, 413], [166, 585, 413], [166, 588, 511], [166, 589, 511], [166, 591, 456], [166, 598, 64], [166, 603, 294], [166, 604, 64], [166, 620, 511], [166, 623, 456], [166, 629, 64], [166, 642, 64], [166, 643, 413], [166, 644, 133], [167, 168, 426], [167, 172, 456], [167, 176, 244], [167, 177, 518], [167, 179, 401], [167, 180, 531], [167, 182, 456], [167, 185, 456], [167, 190, 401], [167, 192, 531], [167, 193, 518], [167, 195, 456], [167, 197, 457], [167, 200, 426], [167, 203, 457], [167, 210, 244], [167, 214, 456], [167, 215, 457], [167, 216, 531], [167, 220, 401], [167, 224, 456], [167, 225, 64], [167, 226, 456], [167, 228, 457], [167, 231, 456], [167, 234, 531], [167, 235, 456], [167, 236, 456], [167, 239, 531], [167, 242, 244], [167, 243, 531], [167, 249, 531], [167, 250, 456], [167, 251, 531], [167, 252, 531], [167, 253, 531], [167, 256, 456], [167, 259, 401], [167, 260, 531], [167, 262, 456], [167, 266, 531], [167, 267, 456], [167, 268, 401], [167, 280, 531], [167, 290, 456], [167, 293, 456], [167, 294, 456], [167, 296, 426], [167, 298, 426], [167, 299, 531], [167, 352, 531], [167, 353, 426], [167, 354, 456], [167, 357, 426], [167, 359, 457], [167, 362, 456], [167, 363, 531], [167, 387, 401], [167, 395, 531], [167, 399, 456], [167, 409, 426], [167, 417, 244], [167, 424, 426], [167, 425, 426], [167, 428, 531], [167, 429, 531], [167, 430, 531], [167, 431, 531], [167, 432, 531], [167, 433, 531], [167, 434, 531], [167, 435, 531], [167, 448, 426], [167, 449, 518], [167, 469, 456], [167, 494, 531], [167, 503, 518], [167, 530, 531], [167, 532, 531], [167, 539, 457], [167, 545, 426], [167, 548, 457], [167, 551, 531], [167, 553, 456], [167, 555, 426], [167, 556, 457], [167, 559, 456], [167, 561, 426], [167, 574, 531], [167, 578, 401], [167, 582, 531], [167, 586, 456], [167, 592, 531], [167, 593, 518], [167, 594, 531], [167, 600, 531], [167, 603, 426], [167, 612, 531], [167, 618, 531], [167, 621, 531], [167, 622, 531], [167, 625, 531], [167, 626, 531], [167, 627, 531], [167, 628, 531], [167, 631, 531], [167, 635, 531], [167, 638, 531], [167, 641, 531], [167, 644, 244], [167, 649, 531], [167, 712, 426], [168, 172, 15], [168, 177, 448], [168, 180, 571], [168, 182, 15], [168, 185, 15], [168, 186, 467], [168, 188, 529], [168, 189, 529], [168, 191, 425], [168, 193, 448], [168, 195, 15], [168, 196, 448], [168, 197, 97], [168, 199, 448], [168, 201, 529], [168, 202, 529], [168, 203, 97], [168, 205, 448], [168, 206, 448], [168, 207, 467], [168, 211, 425], [168, 214, 15], [168, 215, 97], [168, 224, 15], [168, 225, 15], [168, 226, 15], [168, 227, 448], [168, 228, 97], [168, 231, 15], [168, 234, 15], [168, 235, 15], [168, 236, 15], [168, 237, 426], [168, 238, 571], [168, 239, 15], [168, 241, 97], [168, 243, 448], [168, 244, 426], [168, 248, 529], [168, 249, 448], [168, 250, 15], [168, 255, 529], [168, 256, 15], [168, 257, 426], [168, 258, 448], [168, 262, 15], [168, 263, 426], [168, 265, 448], [168, 266, 15], [168, 267, 15], [168, 270, 448], [168, 272, 467], [168, 273, 571], [168, 274, 571], [168, 275, 409], [168, 280, 15], [168, 282, 529], [168, 283, 409], [168, 286, 409], [168, 289, 448], [168, 290, 15], [168, 292, 448], [168, 293, 15], [168, 294, 15], [168, 297, 409], [168, 299, 15], [168, 300, 467], [168, 351, 97], [168, 352, 15], [168, 354, 15], [168, 355, 409], [168, 359, 97], [168, 361, 448], [168, 362, 15], [168, 366, 426], [168, 368, 545], [168, 369, 15], [168, 371, 613], [168, 376, 473], [168, 388, 409], [168, 389, 473], [168, 393, 448], [168, 394, 409], [168, 398, 448], [168, 399, 15], [168, 403, 529], [168, 405, 409], [168, 406, 409], [168, 408, 409], [168, 410, 409], [168, 411, 409], [168, 412, 409], [168, 413, 409], [168, 414, 409], [168, 416, 409], [168, 417, 409], [168, 418, 409], [168, 419, 409], [168, 420, 409], [168, 421, 409], [168, 422, 409], [168, 423, 409], [168, 425, 613], [168, 430, 448], [168, 431, 448], [168, 432, 448], [168, 434, 15], [168, 435, 448], [168, 438, 409], [168, 441, 409], [168, 444, 448], [168, 445, 448], [168, 446, 448], [168, 449, 448], [168, 450, 448], [168, 451, 448], [168, 452, 448], [168, 454, 426], [168, 455, 426], [168, 456, 426], [168, 457, 426], [168, 458, 613], [168, 459, 425], [168, 460, 425], [168, 461, 425], [168, 462, 425], [168, 463, 425], [168, 464, 467], [168, 465, 467], [168, 466, 467], [168, 468, 467], [168, 469, 15], [168, 470, 97], [168, 474, 448], [168, 481, 529], [168, 483, 529], [168, 484, 448], [168, 487, 529], [168, 488, 571], [168, 489, 571], [168, 491, 467], [168, 497, 448], [168, 502, 15], [168, 503, 448], [168, 505, 426], [168, 508, 409], [168, 510, 571], [168, 511, 571], [168, 512, 409], [168, 513, 409], [168, 514, 409], [168, 515, 426], [168, 516, 426], [168, 517, 426], [168, 518, 448], [168, 519, 73], [168, 520, 443], [168, 521, 467], [168, 522, 467], [168, 524, 448], [168, 527, 529], [168, 528, 529], [168, 537, 425], [168, 538, 467], [168, 539, 97], [168, 544, 409], [168, 545, 39], [168, 547, 571], [168, 548, 97], [168, 549, 448], [168, 550, 448], [168, 552, 467], [168, 553, 15], [168, 554, 15], [168, 555, 82], [168, 556, 97], [168, 557, 409], [168, 558, 426], [168, 559, 15], [168, 567, 571], [168, 575, 529], [168, 577, 467], [168, 579, 571], [168, 580, 409], [168, 581, 467], [168, 583, 448], [168, 585, 409], [168, 586, 15], [168, 588, 571], [168, 589, 571], [168, 591, 426], [168, 593, 448], [168, 594, 571], [168, 595, 467], [168, 596, 545], [168, 597, 529], [168, 598, 529], [168, 599, 448], [168, 602, 448], [168, 604, 529], [168, 605, 448], [168, 606, 448], [168, 610, 425], [168, 615, 448], [168, 620, 571], [168, 621, 15], [168, 623, 426], [168, 624, 73], [168, 625, 73], [168, 629, 529], [168, 632, 426], [168, 634, 448], [168, 635, 15], [168, 636, 467], [168, 637, 571], [168, 638, 571], [168, 641, 15], [168, 642, 529], [168, 643, 409], [168, 646, 448], [168, 647, 448], [168, 648, 409], [168, 649, 15], [168, 689, 73], [168, 719, 39], [169, 180, 594], [169, 200, 10], [169, 264, 551], [169, 280, 641], [169, 296, 10], [169, 298, 10], [169, 395, 551], [169, 433, 551], [169, 532, 551], [169, 561, 10], [169, 603, 10], [170, 180, 582], [170, 192, 582], [170, 216, 582], [170, 234, 582], [170, 239, 582], [170, 243, 582], [170, 249, 582], [170, 251, 582], [170, 252, 582], [170, 253, 582], [170, 260, 582], [170, 266, 582], [170, 280, 582], [170, 299, 495], [170, 352, 582], [170, 363, 582], [170, 395, 582], [170, 428, 582], [170, 429, 582], [170, 430, 582], [170, 431, 582], [170, 432, 582], [170, 433, 582], [170, 434, 582], [170, 435, 582], [170, 494, 582], [170, 530, 582], [170, 574, 582], [170, 592, 582], [170, 600, 582], [170, 612, 582], [170, 621, 582], [170, 622, 582], [170, 625, 582], [170, 626, 582], [170, 628, 582], [170, 631, 582], [170, 635, 582], [170, 641, 582], [170, 649, 495], [171, 180, 594], [171, 280, 641], [172, 172, 133], [172, 176, 133], [172, 177, 593], [172, 180, 511], [172, 182, 133], [172, 185, 133], [172, 186, 272], [172, 188, 529], [172, 189, 529], [172, 193, 593], [172, 195, 133], [172, 197, 30], [172, 200, 138], [172, 201, 529], [172, 202, 529], [172, 203, 30], [172, 207, 272], [172, 209, 479], [172, 210, 133], [172, 214, 133], [172, 215, 30], [172, 221, 479], [172, 224, 133], [172, 225, 15], [172, 226, 133], [172, 228, 30], [172, 231, 133], [172, 234, 15], [172, 235, 133], [172, 236, 133], [172, 237, 456], [172, 238, 511], [172, 239, 133], [172, 241, 96], [172, 242, 133], [172, 244, 133], [172, 247, 546], [172, 248, 529], [172, 250, 133], [172, 251, 546], [172, 255, 529], [172, 256, 15], [172, 257, 456], [172, 262, 133], [172, 263, 456], [172, 264, 41], [172, 266, 133], [172, 267, 133], [172, 272, 15], [172, 273, 511], [172, 274, 511], [172, 278, 479], [172, 280, 133], [172, 282, 529], [172, 283, 413], [172, 290, 15], [172, 291, 15], [172, 293, 15], [172, 294, 15], [172, 296, 138], [172, 297, 413], [172, 298, 138], [172, 299, 15], [172, 300, 272], [172, 351, 96], [172, 352, 15], [172, 353, 11], [172, 354, 15], [172, 357, 15], [172, 359, 30], [172, 362, 133], [172, 366, 456], [172, 369, 15], [172, 376, 473], [172, 389, 473], [172, 394, 413], [172, 395, 41], [172, 397, 479], [172, 399, 133], [172, 403, 529], [172, 405, 413], [172, 406, 413], [172, 409, 473], [172, 410, 413], [172, 411, 413], [172, 412, 413], [172, 414, 413], [172, 416, 413], [172, 417, 133], [172, 418, 413], [172, 420, 413], [172, 421, 413], [172, 422, 413], [172, 425, 11], [172, 434, 15], [172, 436, 546], [172, 448, 11], [172, 449, 593], [172, 455, 456], [172, 457, 456], [172, 464, 467], [172, 465, 467], [172, 466, 467], [172, 468, 272], [172, 469, 133], [172, 470, 96], [172, 476, 479], [172, 481, 529], [172, 483, 529], [172, 485, 479], [172, 487, 529], [172, 488, 511], [172, 489, 511], [172, 491, 467], [172, 499, 479], [172, 501, 479], [172, 502, 15], [172, 503, 593], [172, 505, 456], [172, 506, 479], [172, 510, 511], [172, 512, 413], [172, 514, 413], [172, 515, 456], [172, 516, 456], [172, 519, 15], [172, 521, 467], [172, 522, 467], [172, 527, 529], [172, 528, 529], [172, 538, 272], [172, 539, 30], [172, 544, 413], [172, 545, 11], [172, 547, 511], [172, 548, 30], [172, 552, 272], [172, 553, 15], [172, 554, 15], [172, 555, 15], [172, 556, 30], [172, 557, 413], [172, 558, 456], [172, 559, 15], [172, 561, 502], [172, 562, 479], [172, 567, 511], [172, 575, 529], [172, 577, 467], [172, 579, 511], [172, 580, 413], [172, 581, 467], [172, 585, 413], [172, 586, 133], [172, 588, 511], [172, 589, 511], [172, 591, 456], [172, 595, 467], [172, 597, 529], [172, 598, 529], [172, 603, 294], [172, 604, 529], [172, 609, 479], [172, 620, 511], [172, 621, 15], [172, 623, 456], [172, 629, 529], [172, 635, 133], [172, 636, 467], [172, 641, 15], [172, 642, 529], [172, 643, 413], [172, 644, 133], [172, 649, 15], [173, 180, 594], [173, 200, 10], [173, 264, 551], [173, 280, 641], [173, 282, 642], [173, 292, 450], [173, 296, 10], [173, 298, 10], [173, 395, 551], [173, 433, 551], [173, 504, 567], [173, 532, 551], [173, 561, 10], [173, 603, 10], [174, 177, 449], [174, 191, 462], [174, 193, 449], [174, 197, 470], [174, 203, 470], [174, 211, 462], [174, 215, 470], [174, 228, 470], [174, 241, 470], [174, 359, 470], [174, 387, 149], [174, 425, 458], [174, 448, 458], [174, 459, 462], [174, 460, 462], [174, 461, 462], [174, 462, 458], [174, 463, 462], [174, 503, 449], [174, 537, 462], [174, 539, 470], [174, 548, 470], [174, 556, 470], [174, 610, 462], [175, 180, 594], [175, 187, 483], [175, 188, 483], [175, 189, 483], [175, 200, 10], [175, 201, 483], [175, 202, 483], [175, 212, 483], [175, 248, 483], [175, 252, 483], [175, 255, 483], [175, 264, 551], [175, 277, 633], [175, 280, 641], [175, 282, 642], [175, 292, 450], [175, 296, 10], [175, 298, 10], [175, 384, 483], [175, 395, 551], [175, 403, 483], [175, 404, 483], [175, 433, 551], [175, 481, 483], [175, 487, 483], [175, 496, 483], [175, 504, 567], [175, 527, 483], [175, 528, 483], [175, 532, 551], [175, 541, 483], [175, 561, 10], [175, 575, 483], [175, 587, 483], [175, 597, 483], [175, 598, 483], [175, 603, 10], [175, 604, 483], [175, 607, 483], [175, 629, 483], [175, 642, 483], [175, 684, 162], [176, 177, 593], [176, 182, 133], [176, 185, 133], [176, 186, 272], [176, 188, 529], [176, 189, 529], [176, 193, 593], [176, 195, 133], [176, 197, 215], [176, 201, 529], [176, 202, 529], [176, 203, 215], [176, 207, 272], [176, 214, 133], [176, 224, 133], [176, 225, 15], [176, 226, 133], [176, 231, 133], [176, 234, 15], [176, 235, 133], [176, 236, 133], [176, 237, 244], [176, 239, 133], [176, 248, 529], [176, 250, 133], [176, 255, 529], [176, 256, 15], [176, 257, 244], [176, 262, 133], [176, 263, 244], [176, 266, 133], [176, 267, 133], [176, 272, 467], [176, 280, 133], [176, 282, 529], [176, 290, 15], [176, 293, 15], [176, 294, 15], [176, 299, 15], [176, 300, 272], [176, 352, 15], [176, 354, 15], [176, 362, 133], [176, 366, 244], [176, 369, 15], [176, 376, 473], [176, 389, 473], [176, 399, 133], [176, 403, 529], [176, 434, 15], [176, 449, 593], [176, 464, 467], [176, 465, 467], [176, 466, 467], [176, 468, 272], [176, 469, 133], [176, 481, 529], [176, 483, 529], [176, 487, 529], [176, 491, 467], [176, 502, 15], [176, 503, 593], [176, 505, 244], [176, 516, 244], [176, 521, 467], [176, 522, 467], [176, 527, 529], [176, 528, 529], [176, 538, 272], [176, 548, 215], [176, 552, 272], [176, 553, 15], [176, 554, 15], [176, 556, 215], [176, 558, 244], [176, 559, 15], [176, 575, 529], [176, 577, 467], [176, 581, 467], [176, 586, 133], [176, 591, 244], [176, 595, 467], [176, 597, 529], [176, 598, 529], [176, 604, 529], [176, 621, 15], [176, 629, 529], [176, 635, 133], [176, 636, 467], [176, 641, 15], [176, 642, 529], [176, 649, 15], [177, 179, 449], [177, 183, 449], [177, 184, 449], [177, 186, 520], [177, 187, 193], [177, 188, 193], [177, 189, 193], [177, 190, 449], [177, 191, 460], [177, 200, 448], [177, 202, 193], [177, 207, 520], [177, 210, 593], [177, 211, 460], [177, 212, 193], [177, 213, 449], [177, 214, 593], [177, 215, 593], [177, 216, 449], [177, 220, 449], [177, 237, 518], [177, 242, 593], [177, 244, 518], [177, 253, 449], [177, 255, 193], [177, 257, 518], [177, 259, 449], [177, 263, 518], [177, 268, 449], [177, 272, 520], [177, 275, 639], [177, 282, 193], [177, 284, 449], [177, 291, 593], [177, 292, 647], [177, 296, 448], [177, 298, 448], [177, 300, 520], [177, 345, 309], [177, 353, 448], [177, 357, 73], [177, 366, 518], [177, 387, 449], [177, 409, 443], [177, 417, 593], [177, 424, 443], [177, 425, 73], [177, 428, 449], [177, 448, 73], [177, 450, 647], [177, 455, 518], [177, 456, 518], [177, 457, 518], [177, 459, 460], [177, 461, 460], [177, 463, 460], [177, 464, 520], [177, 466, 520], [177, 468, 520], [177, 481, 193], [177, 486, 449], [177, 491, 520], [177, 505, 518], [177, 515, 518], [177, 516, 518], [177, 517, 518], [177, 527, 193], [177, 530, 449], [177, 537, 460], [177, 538, 520], [177, 541, 193], [177, 545, 73], [177, 552, 520], [177, 555, 73], [177, 558, 518], [177, 561, 448], [177, 574, 449], [177, 577, 520], [177, 581, 520], [177, 591, 518], [177, 595, 520], [177, 598, 193], [177, 603, 448], [177, 604, 193], [177, 610, 460], [177, 612, 449], [177, 623, 518], [177, 628, 449], [177, 629, 193], [177, 636, 520], [177, 644, 593], [177, 712, 443], [178, 180, 594], [178, 200, 10], [178, 264, 551], [178, 280, 641], [178, 282, 642], [178, 292, 450], [178, 296, 10], [178, 298, 10], [178, 395, 551], [178, 433, 551], [178, 504, 567], [178, 532, 551], [178, 561, 10], [178, 603, 10], [179, 191, 462], [179, 193, 449], [179, 197, 470], [179, 200, 10], [179, 203, 470], [179, 211, 462], [179, 215, 470], [179, 228, 470], [179, 241, 470], [179, 264, 551], [179, 283, 643], [179, 296, 10], [179, 298, 10], [179, 359, 470], [179, 387, 149], [179, 394, 643], [179, 395, 551], [179, 406, 643], [179, 410, 643], [179, 411, 643], [179, 412, 643], [179, 414, 643], [179, 416, 643], [179, 417, 643], [179, 418, 643], [179, 420, 643], [179, 421, 643], [179, 422, 643], [179, 425, 458], [179, 433, 551], [179, 448, 458], [179, 459, 462], [179, 460, 462], [179, 461, 462], [179, 462, 458], [179, 463, 462], [179, 503, 449], [179, 514, 643], [179, 532, 551], [179, 537, 462], [179, 539, 470], [179, 544, 643], [179, 548, 470], [179, 556, 470], [179, 558, 401], [179, 561, 10], [179, 580, 643], [179, 585, 643], [179, 591, 401], [179, 603, 10], [179, 610, 462], [180, 180, 638], [180, 181, 594], [180, 182, 511], [180, 185, 511], [180, 188, 627], [180, 189, 627], [180, 192, 638], [180, 194, 594], [180, 195, 511], [180, 197, 228], [180, 198, 582], [180, 200, 571], [180, 201, 627], [180, 202, 627], [180, 203, 228], [180, 204, 594], [180, 208, 582], [180, 214, 511], [180, 215, 99], [180, 216, 638], [180, 222, 594], [180, 224, 511], [180, 226, 511], [180, 228, 99], [180, 229, 582], [180, 231, 511], [180, 232, 594], [180, 233, 594], [180, 234, 638], [180, 235, 511], [180, 236, 511], [180, 237, 531], [180, 238, 638], [180, 239, 638], [180, 240, 594], [180, 241, 99], [180, 242, 594], [180, 243, 638], [180, 244, 531], [180, 245, 594], [180, 247, 431], [180, 248, 627], [180, 249, 638], [180, 250, 511], [180, 251, 638], [180, 252, 638], [180, 253, 638], [180, 254, 594], [180, 255, 627], [180, 256, 511], [180, 257, 531], [180, 260, 638], [180, 261, 594], [180, 262, 511], [180, 263, 531], [180, 264, 582], [180, 266, 638], [180, 267, 511], [180, 269, 594], [180, 271, 594], [180, 273, 638], [180, 274, 638], [180, 276, 582], [180, 277, 594], [180, 279, 594], [180, 280, 638], [180, 281, 594], [180, 282, 627], [180, 285, 620], [180, 288, 594], [180, 290, 511], [180, 293, 511], [180, 294, 511], [180, 295, 594], [180, 296, 571], [180, 298, 571], [180, 299, 638], [180, 351, 99], [180, 352, 638], [180, 353, 571], [180, 354, 511], [180, 357, 571], [180, 359, 99], [180, 362, 511], [180, 363, 638], [180, 366, 531], [180, 368, 99], [180, 377, 594], [180, 379, 594], [180, 381, 620], [180, 383, 571], [180, 386, 571], [180, 395, 638], [180, 396, 582], [180, 399, 511], [180, 402, 594], [180, 403, 627], [180, 409, 571], [180, 424, 571], [180, 425, 571], [180, 426, 571], [180, 428, 638], [180, 429, 638], [180, 430, 638], [180, 431, 638], [180, 432, 638], [180, 433, 638], [180, 434, 638], [180, 435, 638], [180, 436, 431], [180, 443, 571], [180, 448, 571], [180, 453, 531], [180, 454, 531], [180, 455, 531], [180, 456, 531], [180, 457, 531], [180, 469, 511], [180, 470, 99], [180, 475, 620], [180, 481, 627], [180, 487, 627], [180, 488, 638], [180, 489, 638], [180, 490, 594], [180, 492, 582], [180, 494, 638], [180, 498, 594], [180, 502, 511], [180, 504, 594], [180, 505, 531], [180, 510, 638], [180, 511, 638], [180, 515, 531], [180, 516, 531], [180, 517, 531], [180, 523, 594], [180, 526, 594], [180, 527, 627], [180, 528, 627], [180, 530, 638], [180, 536, 620], [180, 539, 99], [180, 540, 582], [180, 545, 99], [180, 546, 626], [180, 547, 638], [180, 548, 228], [180, 553, 511], [180, 555, 571], [180, 556, 228], [180, 558, 531], [180, 559, 511], [180, 560, 594], [180, 561, 571], [180, 563, 594], [180, 567, 638], [180, 569, 620], [180, 574, 638], [180, 575, 627], [180, 579, 638], [180, 584, 582], [180, 586, 511], [180, 588, 638], [180, 589, 638], [180, 590, 620], [180, 591, 531], [180, 592, 638], [180, 596, 99], [180, 597, 627], [180, 598, 627], [180, 600, 638], [180, 601, 582], [180, 603, 571], [180, 604, 627], [180, 608, 582], [180, 611, 594], [180, 612, 638], [180, 616, 582], [180, 620, 638], [180, 621, 638], [180, 622, 638], [180, 623, 531], [180, 625, 638], [180, 626, 638], [180, 628, 638], [180, 629, 627], [180, 631, 638], [180, 632, 531], [180, 633, 582], [180, 635, 638], [180, 637, 638], [180, 641, 638], [180, 642, 627], [180, 649, 638], [180, 650, 594], [180, 712, 571], [181, 280, 641], [181, 282, 642], [181, 292, 450], [181, 504, 567], [182, 188, 64], [182, 189, 64], [182, 197, 30], [182, 200, 138], [182, 201, 64], [182, 202, 64], [182, 203, 30], [182, 209, 479], [182, 210, 133], [182, 214, 133], [182, 215, 30], [182, 221, 479], [182, 228, 30], [182, 237, 456], [182, 238, 511], [182, 241, 96], [182, 242, 133], [182, 244, 133], [182, 247, 546], [182, 248, 64], [182, 251, 546], [182, 255, 64], [182, 257, 456], [182, 263, 456], [182, 264, 551], [182, 272, 15], [182, 273, 511], [182, 274, 511], [182, 278, 479], [182, 282, 64], [182, 283, 413], [182, 291, 15], [182, 296, 138], [182, 297, 413], [182, 298, 138], [182, 351, 96], [182, 353, 11], [182, 357, 15], [182, 359, 30], [182, 366, 456], [182, 394, 413], [182, 395, 551], [182, 397, 479], [182, 405, 413], [182, 406, 413], [182, 409, 473], [182, 410, 413], [182, 411, 413], [182, 412, 413], [182, 414, 413], [182, 416, 413], [182, 417, 133], [182, 418, 413], [182, 420, 413], [182, 421, 413], [182, 422, 413], [182, 425, 11], [182, 433, 551], [182, 436, 546], [182, 448, 11], [182, 455, 456], [182, 457, 456], [182, 470, 96], [182, 476, 479], [182, 481, 64], [182, 485, 479], [182, 488, 511], [182, 489, 511], [182, 499, 479], [182, 501, 479], [182, 505, 456], [182, 506, 479], [182, 510, 511], [182, 512, 413], [182, 514, 413], [182, 515, 456], [182, 516, 456], [182, 519, 15], [182, 527, 64], [182, 532, 551], [182, 539, 30], [182, 544, 413], [182, 545, 11], [182, 547, 511], [182, 548, 30], [182, 555, 15], [182, 556, 30], [182, 557, 413], [182, 558, 456], [182, 561, 502], [182, 562, 479], [182, 567, 511], [182, 579, 511], [182, 580, 413], [182, 585, 413], [182, 588, 511], [182, 589, 511], [182, 591, 456], [182, 598, 64], [182, 603, 294], [182, 604, 64], [182, 609, 479], [182, 620, 511], [182, 623, 456], [182, 629, 64], [182, 642, 64], [182, 643, 413], [182, 644, 133], [183, 191, 462], [183, 193, 449], [183, 197, 470], [183, 203, 470], [183, 211, 462], [183, 215, 470], [183, 228, 470], [183, 241, 470], [183, 264, 2], [183, 299, 495], [183, 359, 470], [183, 387, 149], [183, 395, 2], [183, 425, 458], [183, 448, 458], [183, 459, 462], [183, 460, 462], [183, 461, 462], [183, 462, 458], [183, 463, 462], [183, 503, 449], [183, 537, 462], [183, 539, 470], [183, 548, 470], [183, 556, 470], [183, 610, 462], [183, 649, 495], [184, 191, 462], [184, 193, 449], [184, 197, 470], [184, 203, 470], [184, 211, 462], [184, 215, 470], [184, 228, 470], [184, 241, 470], [184, 359, 470], [184, 387, 149], [184, 425, 458], [184, 448, 458], [184, 459, 462], [184, 460, 462], [184, 461, 462], [184, 462, 458], [184, 463, 462], [184, 503, 449], [184, 537, 462], [184, 539, 470], [184, 548, 470], [184, 556, 470], [184, 610, 462], [185, 188, 64], [185, 189, 64], [185, 197, 30], [185, 200, 138], [185, 201, 64], [185, 202, 64], [185, 203, 30], [185, 209, 479], [185, 210, 133], [185, 214, 133], [185, 215, 30], [185, 221, 479], [185, 228, 30], [185, 237, 456], [185, 238, 511], [185, 241, 96], [185, 242, 133], [185, 244, 133], [185, 247, 546], [185, 248, 64], [185, 251, 546], [185, 255, 64], [185, 257, 456], [185, 263, 456], [185, 264, 41], [185, 272, 15], [185, 273, 511], [185, 274, 511], [185, 278, 479], [185, 282, 64], [185, 283, 413], [185, 291, 15], [185, 296, 138], [185, 297, 413], [185, 298, 138], [185, 351, 96], [185, 353, 11], [185, 357, 15], [185, 359, 30], [185, 366, 456], [185, 394, 413], [185, 395, 41], [185, 397, 479], [185, 405, 413], [185, 406, 413], [185, 409, 473], [185, 410, 413], [185, 411, 413], [185, 412, 413], [185, 414, 413], [185, 416, 413], [185, 417, 133], [185, 418, 413], [185, 420, 413], [185, 421, 413], [185, 422, 413], [185, 425, 11], [185, 436, 546], [185, 448, 11], [185, 455, 456], [185, 457, 456], [185, 470, 96], [185, 476, 479], [185, 481, 64], [185, 485, 479], [185, 488, 511], [185, 489, 511], [185, 499, 479], [185, 501, 479], [185, 505, 456], [185, 506, 479], [185, 510, 511], [185, 512, 413], [185, 514, 413], [185, 515, 456], [185, 516, 456], [185, 519, 15], [185, 527, 64], [185, 539, 30], [185, 544, 413], [185, 545, 11], [185, 547, 511], [185, 548, 30], [185, 555, 15], [185, 556, 30], [185, 557, 413], [185, 558, 456], [185, 561, 502], [185, 562, 479], [185, 567, 511], [185, 579, 511], [185, 580, 413], [185, 585, 413], [185, 588, 511], [185, 589, 511], [185, 591, 456], [185, 598, 64], [185, 603, 294], [185, 604, 64], [185, 609, 479], [185, 620, 511], [185, 623, 456], [185, 629, 64], [185, 642, 64], [185, 643, 413], [185, 644, 133], [186, 186, 595], [186, 193, 520], [186, 207, 595], [186, 210, 272], [186, 214, 272], [186, 215, 272], [186, 242, 272], [186, 244, 272], [186, 261, 595], [186, 272, 467], [186, 291, 467], [186, 300, 595], [186, 325, 672], [186, 357, 467], [186, 390, 467], [186, 407, 467], [186, 409, 467], [186, 417, 272], [186, 449, 520], [186, 468, 595], [186, 473, 467], [186, 486, 117], [186, 503, 520], [186, 518, 520], [186, 519, 467], [186, 538, 595], [186, 552, 595], [186, 555, 467], [186, 593, 520], [186, 644, 272], [186, 714, 467], [187, 189, 483], [187, 191, 459], [187, 198, 483], [187, 200, 31], [187, 208, 483], [187, 211, 459], [187, 229, 483], [187, 230, 617], [187, 247, 404], [187, 251, 404], [187, 253, 483], [187, 260, 483], [187, 264, 483], [187, 280, 641], [187, 282, 642], [187, 296, 31], [187, 298, 31], [187, 395, 483], [187, 396, 483], [187, 436, 404], [187, 439, 617], [187, 461, 459], [187, 463, 459], [187, 494, 617], [187, 503, 193], [187, 507, 617], [187, 537, 459], [187, 540, 483], [187, 542, 230], [187, 543, 230], [187, 546, 404], [187, 561, 31], [187, 582, 483], [187, 601, 483], [187, 603, 31], [187, 608, 483], [187, 610, 459], [187, 616, 483], [187, 626, 404], [187, 628, 483], [187, 631, 483], [187, 633, 483], [188, 189, 483], [188, 191, 459], [188, 192, 627], [188, 195, 64], [188, 198, 483], [188, 208, 483], [188, 210, 529], [188, 211, 459], [188, 214, 529], [188, 215, 529], [188, 216, 627], [188, 224, 64], [188, 226, 64], [188, 229, 483], [188, 230, 617], [188, 231, 64], [188, 234, 627], [188, 235, 64], [188, 236, 64], [188, 238, 487], [188, 239, 627], [188, 242, 529], [188, 243, 627], [188, 244, 529], [188, 247, 404], [188, 249, 627], [188, 250, 64], [188, 251, 627], [188, 252, 627], [188, 253, 627], [188, 256, 64], [188, 260, 627], [188, 262, 64], [188, 264, 483], [188, 266, 627], [188, 267, 64], [188, 272, 529], [188, 273, 487], [188, 274, 487], [188, 275, 423], [188, 280, 627], [188, 283, 412], [188, 286, 423], [188, 290, 64], [188, 291, 529], [188, 293, 64], [188, 294, 64], [188, 297, 423], [188, 299, 627], [188, 352, 627], [188, 354, 64], [188, 355, 423], [188, 357, 529], [188, 362, 64], [188, 363, 627], [188, 394, 412], [188, 395, 627], [188, 396, 483], [188, 399, 64], [188, 405, 423], [188, 406, 412], [188, 409, 529], [188, 410, 412], [188, 411, 412], [188, 412, 423], [188, 413, 423], [188, 414, 412], [188, 416, 412], [188, 417, 529], [188, 418, 412], [188, 420, 412], [188, 421, 412], [188, 422, 412], [188, 428, 627], [188, 429, 627], [188, 430, 627], [188, 431, 627], [188, 432, 627], [188, 433, 627], [188, 434, 627], [188, 435, 627], [188, 436, 404], [188, 438, 423], [188, 439, 617], [188, 461, 459], [188, 463, 459], [188, 469, 64], [188, 473, 529], [188, 488, 487], [188, 489, 487], [188, 494, 627], [188, 503, 193], [188, 507, 617], [188, 510, 487], [188, 511, 487], [188, 512, 423], [188, 514, 423], [188, 519, 529], [188, 530, 627], [188, 537, 459], [188, 540, 483], [188, 542, 230], [188, 543, 230], [188, 544, 412], [188, 546, 404], [188, 547, 487], [188, 553, 64], [188, 555, 529], [188, 557, 423], [188, 559, 64], [188, 567, 487], [188, 574, 627], [188, 579, 487], [188, 580, 412], [188, 582, 627], [188, 585, 412], [188, 586, 64], [188, 588, 487], [188, 589, 487], [188, 592, 627], [188, 600, 627], [188, 601, 483], [188, 608, 483], [188, 610, 459], [188, 612, 627], [188, 616, 483], [188, 620, 487], [188, 621, 627], [188, 622, 627], [188, 625, 627], [188, 626, 627], [188, 628, 627], [188, 631, 627], [188, 633, 483], [188, 635, 627], [188, 637, 487], [188, 638, 627], [188, 641, 627], [188, 643, 423], [188, 644, 529], [188, 648, 423], [188, 649, 627], [189, 189, 483], [189, 191, 459], [189, 192, 627], [189, 195, 64], [189, 198, 483], [189, 201, 483], [189, 202, 483], [189, 208, 483], [189, 210, 529], [189, 211, 459], [189, 212, 483], [189, 214, 529], [189, 215, 529], [189, 216, 627], [189, 224, 64], [189, 226, 64], [189, 229, 483], [189, 230, 617], [189, 231, 64], [189, 234, 627], [189, 235, 64], [189, 236, 64], [189, 238, 487], [189, 239, 627], [189, 242, 529], [189, 243, 627], [189, 244, 529], [189, 247, 404], [189, 248, 483], [189, 249, 627], [189, 250, 64], [189, 251, 627], [189, 252, 627], [189, 253, 627], [189, 255, 483], [189, 256, 64], [189, 260, 627], [189, 262, 64], [189, 264, 633], [189, 266, 627], [189, 267, 64], [189, 272, 529], [189, 273, 487], [189, 274, 487], [189, 275, 423], [189, 277, 633], [189, 280, 627], [189, 282, 483], [189, 283, 412], [189, 286, 423], [189, 290, 64], [189, 291, 529], [189, 293, 64], [189, 294, 64], [189, 297, 423], [189, 299, 627], [189, 325, 672], [189, 352, 627], [189, 354, 64], [189, 355, 423], [189, 357, 529], [189, 362, 64], [189, 363, 627], [189, 384, 483], [189, 394, 412], [189, 395, 627], [189, 396, 483], [189, 399, 64], [189, 403, 483], [189, 404, 483], [189, 405, 423], [189, 406, 412], [189, 409, 529], [189, 410, 412], [189, 411, 412], [189, 412, 423], [189, 413, 423], [189, 414, 412], [189, 416, 412], [189, 417, 529], [189, 418, 412], [189, 420, 412], [189, 421, 412], [189, 422, 412], [189, 428, 627], [189, 429, 627], [189, 430, 627], [189, 431, 627], [189, 432, 627], [189, 433, 627], [189, 434, 627], [189, 435, 627], [189, 436, 404], [189, 438, 423], [189, 439, 617], [189, 461, 459], [189, 463, 459], [189, 469, 64], [189, 473, 529], [189, 481, 483], [189, 487, 483], [189, 488, 487], [189, 489, 487], [189, 494, 627], [189, 496, 483], [189, 503, 193], [189, 507, 617], [189, 510, 487], [189, 511, 487], [189, 512, 423], [189, 514, 423], [189, 519, 529], [189, 527, 483], [189, 528, 483], [189, 530, 627], [189, 537, 459], [189, 540, 483], [189, 541, 483], [189, 542, 230], [189, 543, 230], [189, 544, 412], [189, 546, 404], [189, 547, 487], [189, 553, 64], [189, 555, 529], [189, 557, 423], [189, 559, 64], [189, 567, 487], [189, 574, 627], [189, 575, 483], [189, 579, 487], [189, 580, 412], [189, 582, 627], [189, 585, 412], [189, 586, 64], [189, 587, 483], [189, 588, 487], [189, 589, 487], [189, 592, 627], [189, 597, 483], [189, 598, 483], [189, 600, 627], [189, 601, 483], [189, 604, 483], [189, 607, 483], [189, 608, 483], [189, 610, 459], [189, 612, 627], [189, 616, 483], [189, 620, 487], [189, 621, 627], [189, 622, 627], [189, 625, 627], [189, 626, 627], [189, 628, 627], [189, 629, 483], [189, 631, 627], [189, 633, 483], [189, 635, 627], [189, 637, 487], [189, 638, 627], [189, 641, 627], [189, 642, 483], [189, 643, 423], [189, 644, 529], [189, 648, 423], [189, 649, 627], [189, 683, 672], [190, 191, 462], [190, 193, 449], [190, 197, 470], [190, 200, 10], [190, 203, 470], [190, 211, 462], [190, 215, 470], [190, 228, 470], [190, 241, 470], [190, 264, 551], [190, 283, 643], [190, 296, 10], [190, 298, 10], [190, 359, 470], [190, 387, 149], [190, 394, 643], [190, 395, 551], [190, 406, 643], [190, 410, 643], [190, 411, 643], [190, 412, 643], [190, 414, 643], [190, 416, 643], [190, 417, 643], [190, 418, 643], [190, 420, 643], [190, 421, 643], [190, 422, 643], [190, 425, 458], [190, 433, 551], [190, 448, 458], [190, 459, 462], [190, 460, 462], [190, 461, 462], [190, 462, 458], [190, 463, 462], [190, 503, 449], [190, 514, 643], [190, 532, 551], [190, 537, 462], [190, 539, 470], [190, 544, 643], [190, 548, 470], [190, 556, 470], [190, 558, 401], [190, 561, 10], [190, 580, 643], [190, 585, 643], [190, 591, 401], [190, 603, 10], [190, 610, 462], [191, 193, 460], [191, 196, 460], [191, 199, 460], [191, 200, 425], [191, 202, 459], [191, 205, 460], [191, 206, 460], [191, 212, 459], [191, 213, 462], [191, 216, 462], [191, 220, 462], [191, 227, 460], [191, 243, 460], [191, 252, 459], [191, 253, 462], [191, 255, 459], [191, 258, 460], [191, 259, 462], [191, 265, 460], [191, 268, 462], [191, 270, 460], [191, 282, 459], [191, 284, 462], [191, 285, 610], [191, 289, 460], [191, 292, 460], [191, 296, 425], [191, 298, 425], [191, 353, 425], [191, 357, 613], [191, 358, 613], [191, 361, 460], [191, 363, 462], [191, 381, 610], [191, 383, 613], [191, 384, 459], [191, 386, 613], [191, 387, 462], [191, 393, 460], [191, 398, 460], [191, 409, 613], [191, 424, 613], [191, 425, 613], [191, 426, 613], [191, 427, 613], [191, 428, 462], [191, 431, 460], [191, 432, 460], [191, 433, 462], [191, 435, 460], [191, 442, 613], [191, 443, 613], [191, 444, 460], [191, 445, 460], [191, 446, 460], [191, 448, 613], [191, 449, 460], [191, 450, 460], [191, 451, 460], [191, 452, 460], [191, 474, 460], [191, 475, 610], [191, 481, 459], [191, 484, 460], [191, 486, 462], [191, 493, 458], [191, 495, 458], [191, 496, 459], [191, 497, 460], [191, 503, 460], [191, 524, 460], [191, 525, 462], [191, 527, 459], [191, 530, 462], [191, 536, 610], [191, 541, 459], [191, 545, 613], [191, 549, 460], [191, 550, 460], [191, 555, 613], [191, 561, 425], [191, 571, 613], [191, 574, 462], [191, 578, 462], [191, 583, 460], [191, 590, 610], [191, 598, 459], [191, 602, 460], [191, 603, 425], [191, 604, 459], [191, 605, 460], [191, 606, 460], [191, 612, 462], [191, 615, 460], [191, 619, 458], [191, 622, 458], [191, 628, 462], [191, 629, 459], [191, 631, 458], [191, 634, 460], [191, 642, 459], [191, 646, 460], [191, 706, 613], [191, 711, 613], [191, 712, 613], [192, 192, 582], [192, 198, 582], [192, 201, 627], [192, 202, 627], [192, 208, 582], [192, 216, 582], [192, 229, 582], [192, 234, 582], [192, 237, 531], [192, 238, 638], [192, 239, 582], [192, 243, 582], [192, 244, 531], [192, 247, 431], [192, 248, 627], [192, 249, 582], [192, 251, 582], [192, 252, 582], [192, 253, 582], [192, 255, 627], [192, 257, 531], [192, 260, 582], [192, 263, 531], [192, 264, 2], [192, 266, 582], [192, 273, 638], [192, 274, 638], [192, 276, 582], [192, 280, 582], [192, 282, 627], [192, 299, 495], [192, 318, 655], [192, 352, 582], [192, 363, 582], [192, 366, 531], [192, 395, 2], [192, 396, 582], [192, 403, 627], [192, 426, 531], [192, 428, 582], [192, 429, 582], [192, 430, 582], [192, 431, 582], [192, 432, 582], [192, 433, 582], [192, 434, 582], [192, 435, 582], [192, 436, 431], [192, 453, 531], [192, 454, 531], [192, 455, 531], [192, 456, 531], [192, 457, 531], [192, 481, 627], [192, 487, 627], [192, 488, 638], [192, 489, 638], [192, 492, 582], [192, 494, 582], [192, 505, 531], [192, 510, 638], [192, 511, 638], [192, 515, 531], [192, 516, 531], [192, 517, 531], [192, 527, 627], [192, 528, 627], [192, 530, 582], [192, 540, 582], [192, 546, 626], [192, 547, 638], [192, 558, 531], [192, 567, 638], [192, 574, 582], [192, 575, 627], [192, 579, 638], [192, 584, 582], [192, 588, 638], [192, 589, 638], [192, 591, 531], [192, 592, 582], [192, 597, 627], [192, 598, 627], [192, 600, 582], [192, 601, 582], [192, 604, 627], [192, 608, 582], [192, 612, 582], [192, 616, 582], [192, 620, 638], [192, 621, 582], [192, 622, 582], [192, 623, 531], [192, 625, 582], [192, 626, 582], [192, 628, 582], [192, 629, 627], [192, 631, 582], [192, 632, 531], [192, 633, 582], [192, 635, 582], [192, 637, 638], [192, 641, 582], [192, 642, 627], [192, 649, 495], [193, 200, 448], [193, 207, 520], [193, 210, 593], [193, 211, 460], [193, 213, 449], [193, 214, 593], [193, 215, 593], [193, 216, 449], [193, 220, 449], [193, 237, 518], [193, 242, 593], [193, 244, 518], [193, 253, 449], [193, 257, 518], [193, 259, 449], [193, 263, 518], [193, 268, 449], [193, 272, 520], [193, 275, 639], [193, 284, 449], [193, 291, 593], [193, 292, 647], [193, 296, 448], [193, 298, 448], [193, 300, 520], [193, 353, 448], [193, 357, 73], [193, 366, 518], [193, 387, 449], [193, 409, 443], [193, 417, 593], [193, 424, 443], [193, 425, 73], [193, 428, 449], [193, 448, 73], [193, 450, 647], [193, 455, 518], [193, 456, 518], [193, 457, 518], [193, 459, 460], [193, 461, 460], [193, 463, 460], [193, 464, 520], [193, 466, 520], [193, 468, 520], [193, 486, 449], [193, 491, 520], [193, 505, 518], [193, 515, 518], [193, 516, 518], [193, 517, 518], [193, 530, 449], [193, 537, 460], [193, 538, 520], [193, 545, 73], [193, 552, 520], [193, 555, 73], [193, 558, 518], [193, 561, 448], [193, 574, 449], [193, 577, 520], [193, 581, 520], [193, 591, 518], [193, 595, 520], [193, 603, 448], [193, 610, 460], [193, 612, 449], [193, 623, 518], [193, 628, 449], [193, 636, 520], [193, 644, 593], [193, 712, 443], [194, 200, 31], [194, 280, 641], [194, 296, 31], [194, 298, 31], [194, 561, 31], [194, 603, 31], [195, 197, 30], [195, 200, 138], [195, 201, 64], [195, 202, 64], [195, 203, 30], [195, 210, 133], [195, 214, 133], [195, 215, 30], [195, 228, 30], [195, 237, 456], [195, 238, 511], [195, 241, 96], [195, 242, 133], [195, 244, 133], [195, 247, 546], [195, 248, 64], [195, 251, 546], [195, 255, 64], [195, 257, 456], [195, 263, 456], [195, 264, 41], [195, 272, 15], [195, 273, 511], [195, 274, 511], [195, 275, 639], [195, 282, 64], [195, 283, 413], [195, 291, 15], [195, 296, 138], [195, 297, 413], [195, 298, 138], [195, 351, 96], [195, 353, 11], [195, 357, 15], [195, 359, 30], [195, 366, 456], [195, 394, 413], [195, 395, 41], [195, 405, 413], [195, 406, 413], [195, 409, 473], [195, 410, 413], [195, 411, 413], [195, 412, 413], [195, 414, 413], [195, 416, 413], [195, 417, 133], [195, 418, 413], [195, 420, 413], [195, 421, 413], [195, 422, 413], [195, 425, 11], [195, 436, 546], [195, 448, 11], [195, 455, 456], [195, 457, 456], [195, 470, 96], [195, 481, 64], [195, 488, 511], [195, 489, 511], [195, 505, 456], [195, 510, 511], [195, 512, 413], [195, 514, 413], [195, 515, 456], [195, 516, 456], [195, 519, 15], [195, 527, 64], [195, 539, 30], [195, 544, 413], [195, 545, 11], [195, 547, 511], [195, 548, 30], [195, 555, 15], [195, 556, 30], [195, 557, 413], [195, 558, 456], [195, 561, 502], [195, 567, 511], [195, 579, 511], [195, 580, 413], [195, 585, 413], [195, 588, 511], [195, 589, 511], [195, 591, 456], [195, 598, 64], [195, 603, 294], [195, 604, 64], [195, 620, 511], [195, 623, 456], [195, 629, 64], [195, 642, 64], [195, 643, 413], [195, 644, 133], [196, 200, 448], [196, 211, 460], [196, 275, 639], [196, 292, 647], [196, 296, 448], [196, 298, 448], [196, 353, 448], [196, 357, 73], [196, 425, 73], [196, 448, 73], [196, 450, 647], [196, 459, 460], [196, 461, 460], [196, 463, 460], [196, 537, 460], [196, 545, 73], [196, 555, 73], [196, 561, 448], [196, 603, 448], [196, 610, 460], [197, 200, 97], [197, 210, 154], [197, 213, 470], [197, 214, 30], [197, 216, 470], [197, 220, 470], [197, 224, 30], [197, 225, 96], [197, 226, 30], [197, 231, 30], [197, 235, 30], [197, 236, 30], [197, 237, 457], [197, 238, 228], [197, 239, 30], [197, 242, 154], [197, 244, 457], [197, 247, 539], [197, 250, 30], [197, 253, 470], [197, 256, 96], [197, 257, 457], [197, 259, 470], [197, 262, 30], [197, 263, 457], [197, 266, 30], [197, 267, 30], [197, 268, 470], [197, 273, 228], [197, 274, 228], [197, 280, 30], [197, 282, 642], [197, 284, 470], [197, 290, 30], [197, 293, 30], [197, 294, 96], [197, 296, 97], [197, 298, 97], [197, 299, 96], [197, 352, 96], [197, 353, 97], [197, 354, 96], [197, 357, 545], [197, 362, 30], [197, 366, 457], [197, 387, 470], [197, 399, 30], [197, 409, 39], [197, 417, 215], [197, 424, 39], [197, 425, 545], [197, 428, 470], [197, 436, 539], [197, 448, 545], [197, 455, 457], [197, 469, 30], [197, 486, 470], [197, 488, 228], [197, 489, 99], [197, 502, 96], [197, 505, 457], [197, 510, 228], [197, 511, 99], [197, 515, 457], [197, 516, 457], [197, 530, 470], [197, 545, 39], [197, 547, 228], [197, 553, 96], [197, 555, 39], [197, 558, 457], [197, 559, 96], [197, 561, 97], [197, 567, 99], [197, 574, 470], [197, 579, 228], [197, 586, 30], [197, 588, 228], [197, 589, 228], [197, 591, 457], [197, 603, 97], [197, 612, 470], [197, 620, 99], [197, 628, 470], [197, 635, 30], [197, 637, 99], [197, 641, 96], [197, 644, 154], [197, 649, 96], [197, 712, 39], [198, 201, 483], [198, 202, 483], [198, 212, 483], [198, 216, 582], [198, 234, 582], [198, 239, 582], [198, 243, 582], [198, 248, 483], [198, 249, 582], [198, 251, 582], [198, 252, 582], [198, 253, 582], [198, 255, 483], [198, 260, 582], [198, 264, 633], [198, 266, 582], [198, 277, 633], [198, 280, 582], [198, 282, 483], [198, 299, 495], [198, 325, 672], [198, 352, 582], [198, 363, 582], [198, 384, 483], [198, 395, 582], [198, 403, 483], [198, 404, 483], [198, 428, 582], [198, 429, 582], [198, 430, 582], [198, 431, 582], [198, 432, 582], [198, 433, 582], [198, 434, 582], [198, 435, 582], [198, 481, 483], [198, 487, 483], [198, 494, 582], [198, 496, 483], [198, 527, 483], [198, 528, 483], [198, 530, 582], [198, 541, 483], [198, 574, 582], [198, 575, 483], [198, 587, 483], [198, 592, 582], [198, 597, 483], [198, 598, 483], [198, 600, 582], [198, 604, 483], [198, 607, 483], [198, 612, 582], [198, 621, 582], [198, 622, 582], [198, 625, 582], [198, 626, 582], [198, 628, 582], [198, 629, 483], [198, 631, 582], [198, 635, 582], [198, 641, 582], [198, 642, 483], [198, 649, 495], [198, 683, 672], [199, 200, 448], [199, 211, 460], [199, 275, 639], [199, 292, 647], [199, 296, 448], [199, 298, 448], [199, 353, 448], [199, 357, 73], [199, 425, 73], [199, 448, 73], [199, 450, 647], [199, 459, 460], [199, 461, 460], [199, 463, 460], [199, 537, 460], [199, 545, 73], [199, 555, 73], [199, 561, 448], [199, 603, 448], [199, 610, 460], [200, 202, 31], [200, 203, 97], [200, 205, 448], [200, 206, 448], [200, 211, 425], [200, 212, 31], [200, 214, 138], [200, 215, 97], [200, 218, 31], [200, 219, 31], [200, 220, 10], [200, 222, 31], [200, 224, 138], [200, 225, 11], [200, 226, 138], [200, 227, 448], [200, 228, 97], [200, 231, 138], [200, 232, 31], [200, 233, 10], [200, 234, 11], [200, 235, 138], [200, 236, 138], [200, 237, 426], [200, 238, 571], [200, 239, 138], [200, 240, 31], [200, 241, 97], [200, 243, 448], [200, 244, 426], [200, 245, 31], [200, 246, 31], [200, 249, 448], [200, 250, 138], [200, 253, 10], [200, 254, 31], [200, 256, 502], [200, 257, 426], [200, 258, 448], [200, 259, 10], [200, 262, 138], [200, 263, 426], [200, 265, 448], [200, 266, 138], [200, 267, 138], [200, 268, 10], [200, 269, 10], [200, 270, 448], [200, 271, 10], [200, 273, 571], [200, 274, 571], [200, 275, 409], [200, 277, 31], [200, 279, 10], [200, 280, 138], [200, 283, 409], [200, 285, 570], [200, 286, 409], [200, 287, 31], [200, 288, 10], [200, 289, 448], [200, 290, 294], [200, 292, 448], [200, 293, 294], [200, 294, 502], [200, 297, 409], [200, 298, 31], [200, 299, 502], [200, 351, 97], [200, 352, 11], [200, 354, 502], [200, 355, 409], [200, 359, 97], [200, 361, 448], [200, 362, 138], [200, 366, 426], [200, 368, 545], [200, 369, 11], [200, 371, 613], [200, 384, 31], [200, 387, 10], [200, 388, 409], [200, 393, 448], [200, 394, 409], [200, 398, 448], [200, 399, 138], [200, 402, 31], [200, 405, 409], [200, 406, 409], [200, 408, 409], [200, 410, 409], [200, 411, 409], [200, 412, 409], [200, 413, 409], [200, 414, 409], [200, 416, 409], [200, 417, 409], [200, 418, 409], [200, 419, 409], [200, 420, 409], [200, 421, 409], [200, 422, 409], [200, 423, 409], [200, 425, 613], [200, 430, 448], [200, 431, 448], [200, 432, 448], [200, 435, 448], [200, 438, 409], [200, 441, 409], [200, 444, 448], [200, 445, 448], [200, 446, 448], [200, 449, 448], [200, 450, 448], [200, 451, 448], [200, 452, 448], [200, 454, 426], [200, 455, 426], [200, 456, 426], [200, 457, 426], [200, 458, 613], [200, 459, 425], [200, 460, 425], [200, 461, 425], [200, 462, 425], [200, 463, 425], [200, 469, 138], [200, 470, 97], [200, 474, 448], [200, 484, 448], [200, 488, 571], [200, 489, 571], [200, 490, 31], [200, 497, 448], [200, 502, 11], [200, 503, 448], [200, 505, 426], [200, 508, 409], [200, 510, 571], [200, 511, 571], [200, 512, 409], [200, 513, 409], [200, 514, 409], [200, 515, 426], [200, 516, 426], [200, 517, 426], [200, 518, 448], [200, 519, 73], [200, 520, 443], [200, 524, 448], [200, 530, 10], [200, 534, 31], [200, 537, 425], [200, 539, 97], [200, 544, 409], [200, 545, 39], [200, 547, 571], [200, 548, 97], [200, 549, 448], [200, 550, 448], [200, 553, 502], [200, 554, 11], [200, 556, 97], [200, 557, 409], [200, 558, 426], [200, 559, 502], [200, 561, 31], [200, 563, 10], [200, 567, 571], [200, 574, 10], [200, 578, 10], [200, 579, 571], [200, 580, 409], [200, 583, 448], [200, 585, 409], [200, 586, 138], [200, 588, 571], [200, 589, 571], [200, 591, 426], [200, 593, 448], [200, 594, 571], [200, 596, 545], [200, 599, 448], [200, 600, 10], [200, 602, 448], [200, 604, 31], [200, 605, 448], [200, 606, 448], [200, 610, 425], [200, 611, 31], [200, 615, 448], [200, 620, 571], [200, 621, 11], [200, 623, 426], [200, 624, 73], [200, 625, 73], [200, 628, 10], [200, 632, 426], [200, 634, 448], [200, 635, 138], [200, 637, 571], [200, 638, 571], [200, 641, 11], [200, 643, 409], [200, 646, 448], [200, 647, 448], [200, 648, 409], [200, 649, 11], [200, 719, 39], [201, 208, 483], [201, 210, 529], [201, 214, 529], [201, 215, 529], [201, 216, 627], [201, 224, 64], [201, 226, 64], [201, 229, 483], [201, 230, 617], [201, 231, 64], [201, 234, 627], [201, 235, 64], [201, 236, 64], [201, 238, 487], [201, 239, 627], [201, 242, 529], [201, 243, 627], [201, 244, 529], [201, 247, 404], [201, 249, 627], [201, 250, 64], [201, 251, 627], [201, 252, 627], [201, 253, 627], [201, 256, 64], [201, 260, 627], [201, 262, 64], [201, 264, 483], [201, 266, 627], [201, 267, 64], [201, 272, 529], [201, 273, 487], [201, 274, 487], [201, 275, 423], [201, 280, 627], [201, 283, 423], [201, 286, 423], [201, 290, 64], [201, 291, 529], [201, 293, 64], [201, 294, 64], [201, 297, 423], [201, 299, 627], [201, 352, 627], [201, 354, 64], [201, 355, 423], [201, 357, 529], [201, 362, 64], [201, 363, 627], [201, 394, 423], [201, 395, 627], [201, 396, 483], [201, 399, 64], [201, 405, 423], [201, 406, 423], [201, 409, 529], [201, 410, 423], [201, 411, 423], [201, 412, 423], [201, 413, 423], [201, 414, 423], [201, 416, 423], [201, 417, 529], [201, 418, 423], [201, 420, 423], [201, 421, 423], [201, 422, 423], [201, 428, 627], [201, 429, 627], [201, 430, 627], [201, 431, 627], [201, 432, 627], [201, 433, 627], [201, 434, 627], [201, 435, 627], [201, 436, 404], [201, 438, 423], [201, 439, 617], [201, 469, 64], [201, 473, 529], [201, 488, 487], [201, 489, 487], [201, 494, 627], [201, 507, 617], [201, 510, 487], [201, 511, 487], [201, 512, 423], [201, 514, 423], [201, 519, 529], [201, 530, 627], [201, 540, 483], [201, 542, 230], [201, 543, 230], [201, 544, 423], [201, 546, 404], [201, 547, 487], [201, 553, 64], [201, 555, 529], [201, 557, 423], [201, 559, 64], [201, 567, 487], [201, 574, 627], [201, 579, 487], [201, 580, 423], [201, 582, 627], [201, 585, 423], [201, 586, 64], [201, 588, 487], [201, 589, 487], [201, 592, 627], [201, 600, 627], [201, 601, 483], [201, 608, 483], [201, 612, 627], [201, 616, 483], [201, 620, 487], [201, 621, 627], [201, 622, 627], [201, 625, 627], [201, 626, 627], [201, 628, 627], [201, 631, 627], [201, 633, 483], [201, 635, 627], [201, 637, 487], [201, 638, 627], [201, 641, 627], [201, 643, 423], [201, 644, 529], [201, 648, 423], [201, 649, 627], [202, 208, 483], [202, 210, 529], [202, 211, 459], [202, 214, 529], [202, 215, 529], [202, 216, 627], [202, 224, 64], [202, 226, 64], [202, 229, 483], [202, 230, 617], [202, 231, 64], [202, 234, 627], [202, 235, 64], [202, 236, 64], [202, 238, 487], [202, 239, 627], [202, 242, 529], [202, 243, 627], [202, 244, 529], [202, 247, 404], [202, 249, 627], [202, 250, 64], [202, 251, 627], [202, 252, 627], [202, 253, 627], [202, 256, 64], [202, 260, 627], [202, 262, 64], [202, 264, 483], [202, 266, 627], [202, 267, 64], [202, 272, 529], [202, 273, 487], [202, 274, 487], [202, 275, 423], [202, 280, 627], [202, 282, 642], [202, 283, 412], [202, 286, 423], [202, 290, 64], [202, 291, 529], [202, 293, 64], [202, 294, 64], [202, 296, 31], [202, 297, 423], [202, 298, 31], [202, 299, 627], [202, 352, 627], [202, 354, 64], [202, 355, 423], [202, 357, 529], [202, 362, 64], [202, 363, 627], [202, 394, 412], [202, 395, 627], [202, 396, 483], [202, 399, 64], [202, 405, 423], [202, 406, 412], [202, 409, 529], [202, 410, 412], [202, 411, 412], [202, 412, 423], [202, 413, 423], [202, 414, 412], [202, 416, 412], [202, 417, 529], [202, 418, 412], [202, 420, 412], [202, 421, 412], [202, 422, 412], [202, 428, 627], [202, 429, 627], [202, 430, 627], [202, 431, 627], [202, 432, 627], [202, 433, 627], [202, 434, 627], [202, 435, 627], [202, 436, 404], [202, 438, 423], [202, 439, 617], [202, 461, 459], [202, 463, 459], [202, 469, 64], [202, 473, 529], [202, 488, 487], [202, 489, 487], [202, 494, 627], [202, 503, 193], [202, 507, 617], [202, 510, 487], [202, 511, 487], [202, 512, 423], [202, 514, 423], [202, 519, 529], [202, 530, 627], [202, 537, 459], [202, 540, 483], [202, 542, 230], [202, 543, 230], [202, 544, 412], [202, 546, 404], [202, 547, 487], [202, 548, 9], [202, 553, 64], [202, 555, 529], [202, 557, 423], [202, 559, 64], [202, 561, 31], [202, 567, 487], [202, 574, 627], [202, 579, 487], [202, 580, 412], [202, 582, 627], [202, 585, 412], [202, 586, 64], [202, 588, 487], [202, 589, 487], [202, 592, 627], [202, 600, 627], [202, 601, 483], [202, 603, 31], [202, 608, 483], [202, 610, 459], [202, 612, 627], [202, 616, 483], [202, 620, 487], [202, 621, 627], [202, 622, 627], [202, 625, 627], [202, 626, 627], [202, 628, 627], [202, 631, 627], [202, 633, 483], [202, 635, 627], [202, 637, 487], [202, 638, 627], [202, 641, 627], [202, 643, 423], [202, 644, 529], [202, 648, 423], [202, 649, 627], [203, 210, 154], [203, 213, 470], [203, 214, 30], [203, 216, 470], [203, 220, 470], [203, 224, 30], [203, 225, 96], [203, 226, 30], [203, 231, 30], [203, 235, 30], [203, 236, 30], [203, 237, 457], [203, 238, 228], [203, 239, 30], [203, 242, 154], [203, 244, 457], [203, 247, 539], [203, 250, 30], [203, 253, 470], [203, 256, 96], [203, 257, 457], [203, 259, 470], [203, 262, 30], [203, 263, 457], [203, 266, 30], [203, 267, 30], [203, 268, 470], [203, 273, 228], [203, 274, 228], [203, 280, 30], [203, 282, 642], [203, 284, 470], [203, 290, 30], [203, 293, 30], [203, 294, 96], [203, 296, 97], [203, 298, 97], [203, 299, 96], [203, 352, 96], [203, 353, 97], [203, 354, 96], [203, 357, 545], [203, 362, 30], [203, 366, 457], [203, 387, 470], [203, 399, 30], [203, 409, 39], [203, 417, 215], [203, 424, 39], [203, 425, 545], [203, 428, 470], [203, 436, 539], [203, 448, 545], [203, 455, 457], [203, 469, 30], [203, 486, 470], [203, 488, 228], [203, 489, 99], [203, 502, 96], [203, 505, 457], [203, 510, 228], [203, 511, 99], [203, 515, 457], [203, 516, 457], [203, 530, 470], [203, 545, 39], [203, 547, 228], [203, 553, 96], [203, 555, 39], [203, 558, 457], [203, 559, 96], [203, 561, 97], [203, 567, 99], [203, 574, 470], [203, 579, 228], [203, 586, 30], [203, 588, 228], [203, 589, 228], [203, 591, 457], [203, 603, 97], [203, 612, 470], [203, 620, 99], [203, 628, 470], [203, 635, 30], [203, 637, 99], [203, 641, 96], [203, 644, 154], [203, 649, 96], [203, 712, 39], [205, 211, 460], [205, 275, 639], [205, 292, 647], [205, 296, 448], [205, 298, 448], [205, 353, 448], [205, 357, 73], [205, 425, 73], [205, 448, 73], [205, 450, 647], [205, 459, 460], [205, 461, 460], [205, 463, 460], [205, 537, 460], [205, 545, 73], [205, 555, 73], [205, 561, 448], [205, 603, 448], [205, 610, 460], [206, 211, 460], [206, 275, 639], [206, 280, 641], [206, 282, 642], [206, 292, 647], [206, 296, 448], [206, 298, 448], [206, 353, 448], [206, 357, 73], [206, 425, 73], [206, 448, 73], [206, 450, 647], [206, 459, 460], [206, 461, 460], [206, 463, 460], [206, 537, 460], [206, 545, 73], [206, 555, 73], [206, 561, 448], [206, 603, 448], [206, 610, 460], [207, 210, 272], [207, 214, 272], [207, 215, 272], [207, 242, 272], [207, 244, 272], [207, 261, 595], [207, 272, 467], [207, 291, 467], [207, 357, 467], [207, 390, 467], [207, 407, 467], [207, 409, 467], [207, 417, 272], [207, 449, 520], [207, 473, 467], [207, 486, 117], [207, 503, 520], [207, 518, 520], [207, 519, 467], [207, 555, 467], [207, 593, 520], [207, 644, 272], [207, 714, 467], [208, 212, 483], [208, 216, 582], [208, 234, 582], [208, 239, 582], [208, 243, 582], [208, 248, 483], [208, 249, 582], [208, 251, 582], [208, 252, 582], [208, 253, 582], [208, 255, 483], [208, 260, 582], [208, 264, 2], [208, 266, 582], [208, 277, 633], [208, 280, 582], [208, 282, 483], [208, 299, 495], [208, 352, 582], [208, 363, 582], [208, 384, 483], [208, 395, 2], [208, 403, 483], [208, 404, 483], [208, 428, 582], [208, 429, 582], [208, 430, 582], [208, 431, 582], [208, 432, 582], [208, 433, 582], [208, 434, 582], [208, 435, 582], [208, 481, 483], [208, 487, 483], [208, 494, 582], [208, 496, 483], [208, 527, 483], [208, 528, 483], [208, 530, 582], [208, 541, 483], [208, 574, 582], [208, 575, 483], [208, 587, 483], [208, 592, 582], [208, 597, 483], [208, 598, 483], [208, 600, 582], [208, 604, 483], [208, 607, 483], [208, 612, 582], [208, 621, 582], [208, 622, 582], [208, 625, 582], [208, 626, 582], [208, 628, 582], [208, 629, 483], [208, 631, 582], [208, 635, 582], [208, 641, 582], [208, 642, 483], [208, 649, 495], [209, 224, 479], [209, 362, 479], [209, 399, 479], [209, 469, 479], [209, 480, 533], [209, 586, 479], [209, 635, 479], [210, 214, 133], [210, 224, 133], [210, 225, 15], [210, 226, 133], [210, 231, 133], [210, 234, 15], [210, 235, 133], [210, 236, 133], [210, 237, 244], [210, 239, 133], [210, 248, 529], [210, 250, 133], [210, 255, 529], [210, 256, 15], [210, 257, 244], [210, 262, 133], [210, 263, 244], [210, 266, 133], [210, 267, 133], [210, 272, 467], [210, 273, 157], [210, 274, 157], [210, 280, 133], [210, 282, 529], [210, 290, 15], [210, 293, 15], [210, 294, 15], [210, 299, 15], [210, 300, 272], [210, 352, 15], [210, 354, 15], [210, 362, 133], [210, 366, 244], [210, 369, 15], [210, 376, 473], [210, 389, 473], [210, 399, 133], [210, 403, 529], [210, 434, 15], [210, 449, 593], [210, 464, 467], [210, 465, 467], [210, 466, 467], [210, 468, 272], [210, 469, 133], [210, 481, 529], [210, 483, 529], [210, 487, 529], [210, 488, 157], [210, 491, 467], [210, 502, 15], [210, 503, 593], [210, 505, 244], [210, 516, 244], [210, 521, 467], [210, 522, 467], [210, 527, 529], [210, 528, 529], [210, 538, 272], [210, 547, 157], [210, 548, 154], [210, 552, 272], [210, 553, 15], [210, 554, 15], [210, 556, 215], [210, 558, 244], [210, 559, 15], [210, 575, 529], [210, 577, 467], [210, 581, 467], [210, 586, 133], [210, 589, 157], [210, 591, 244], [210, 595, 467], [210, 597, 529], [210, 598, 529], [210, 604, 529], [210, 621, 15], [210, 629, 529], [210, 635, 133], [210, 636, 467], [210, 641, 15], [210, 642, 529], [210, 649, 15], [211, 212, 459], [211, 213, 462], [211, 216, 462], [211, 220, 462], [211, 227, 460], [211, 243, 460], [211, 252, 459], [211, 253, 462], [211, 255, 459], [211, 258, 460], [211, 259, 462], [211, 265, 460], [211, 268, 462], [211, 270, 460], [211, 282, 459], [211, 284, 462], [211, 285, 610], [211, 289, 460], [211, 292, 460], [211, 296, 425], [211, 298, 425], [211, 353, 425], [211, 357, 613], [211, 358, 613], [211, 361, 460], [211, 363, 462], [211, 381, 610], [211, 383, 613], [211, 384, 459], [211, 386, 613], [211, 387, 462], [211, 393, 460], [211, 398, 460], [211, 409, 613], [211, 424, 613], [211, 425, 613], [211, 426, 613], [211, 427, 613], [211, 428, 462], [211, 431, 460], [211, 432, 460], [211, 433, 462], [211, 435, 460], [211, 442, 613], [211, 443, 613], [211, 444, 460], [211, 445, 460], [211, 446, 460], [211, 448, 613], [211, 449, 460], [211, 450, 460], [211, 451, 460], [211, 452, 460], [211, 474, 460], [211, 475, 610], [211, 481, 459], [211, 484, 460], [211, 486, 462], [211, 493, 458], [211, 495, 458], [211, 496, 459], [211, 497, 460], [211, 503, 460], [211, 524, 460], [211, 525, 462], [211, 527, 459], [211, 530, 462], [211, 536, 610], [211, 541, 459], [211, 545, 613], [211, 549, 460], [211, 550, 460], [211, 555, 613], [211, 561, 425], [211, 571, 613], [211, 574, 462], [211, 578, 462], [211, 583, 460], [211, 590, 610], [211, 598, 459], [211, 602, 460], [211, 603, 425], [211, 604, 459], [211, 605, 460], [211, 606, 460], [211, 612, 462], [211, 615, 460], [211, 619, 458], [211, 622, 458], [211, 628, 462], [211, 629, 459], [211, 631, 458], [211, 634, 460], [211, 642, 459], [211, 646, 460], [211, 706, 613], [211, 711, 613], [211, 712, 613], [212, 229, 483], [212, 230, 617], [212, 247, 404], [212, 251, 404], [212, 253, 483], [212, 260, 483], [212, 264, 483], [212, 280, 641], [212, 282, 642], [212, 296, 31], [212, 298, 31], [212, 395, 483], [212, 396, 483], [212, 436, 404], [212, 439, 617], [212, 461, 459], [212, 463, 459], [212, 494, 617], [212, 503, 193], [212, 507, 617], [212, 537, 459], [212, 540, 483], [212, 542, 230], [212, 543, 230], [212, 546, 404], [212, 561, 31], [212, 582, 483], [212, 601, 483], [212, 603, 31], [212, 608, 483], [212, 610, 459], [212, 616, 483], [212, 626, 404], [212, 628, 483], [212, 631, 483], [212, 633, 483], [213, 215, 470], [213, 228, 470], [213, 241, 470], [213, 275, 639], [213, 359, 470], [213, 387, 149], [213, 425, 458], [213, 448, 458], [213, 459, 462], [213, 460, 462], [213, 461, 462], [213, 462, 458], [213, 463, 462], [213, 503, 449], [213, 537, 462], [213, 539, 470], [213, 548, 470], [213, 556, 470], [213, 610, 462], [214, 214, 133], [214, 215, 30], [214, 224, 133], [214, 225, 15], [214, 226, 133], [214, 228, 30], [214, 231, 133], [214, 234, 15], [214, 235, 133], [214, 236, 133], [214, 237, 456], [214, 238, 511], [214, 239, 133], [214, 241, 96], [214, 242, 133], [214, 244, 133], [214, 247, 546], [214, 248, 529], [214, 250, 133], [214, 251, 546], [214, 255, 529], [214, 256, 15], [214, 257, 456], [214, 262, 133], [214, 263, 456], [214, 264, 41], [214, 266, 133], [214, 267, 133], [214, 272, 15], [214, 273, 511], [214, 274, 511], [214, 280, 133], [214, 282, 529], [214, 283, 413], [214, 290, 15], [214, 291, 15], [214, 293, 15], [214, 294, 15], [214, 296, 138], [214, 297, 413], [214, 298, 138], [214, 299, 15], [214, 300, 272], [214, 351, 96], [214, 352, 15], [214, 353, 11], [214, 354, 15], [214, 357, 15], [214, 359, 30], [214, 362, 133], [214, 366, 456], [214, 369, 15], [214, 376, 473], [214, 389, 473], [214, 394, 413], [214, 395, 41], [214, 399, 133], [214, 403, 529], [214, 405, 413], [214, 406, 413], [214, 409, 473], [214, 410, 413], [214, 411, 413], [214, 412, 413], [214, 414, 413], [214, 416, 413], [214, 417, 133], [214, 418, 413], [214, 420, 413], [214, 421, 413], [214, 422, 413], [214, 425, 11], [214, 434, 15], [214, 436, 546], [214, 448, 11], [214, 449, 593], [214, 455, 456], [214, 457, 456], [214, 464, 467], [214, 465, 467], [214, 466, 467], [214, 468, 272], [214, 469, 133], [214, 470, 96], [214, 481, 529], [214, 483, 529], [214, 487, 529], [214, 488, 511], [214, 489, 511], [214, 491, 467], [214, 502, 15], [214, 503, 593], [214, 505, 456], [214, 510, 511], [214, 512, 413], [214, 514, 413], [214, 515, 456], [214, 516, 456], [214, 519, 15], [214, 521, 467], [214, 522, 467], [214, 527, 529], [214, 528, 529], [214, 538, 272], [214, 539, 30], [214, 544, 413], [214, 545, 11], [214, 547, 511], [214, 548, 30], [214, 552, 272], [214, 553, 15], [214, 554, 15], [214, 555, 15], [214, 556, 30], [214, 557, 413], [214, 558, 456], [214, 559, 15], [214, 561, 502], [214, 567, 511], [214, 575, 529], [214, 577, 467], [214, 579, 511], [214, 580, 413], [214, 581, 467], [214, 585, 413], [214, 586, 133], [214, 588, 511], [214, 589, 511], [214, 591, 456], [214, 595, 467], [214, 597, 529], [214, 598, 529], [214, 603, 294], [214, 604, 529], [214, 620, 511], [214, 621, 15], [214, 623, 456], [214, 629, 529], [214, 635, 133], [214, 636, 467], [214, 641, 15], [214, 642, 529], [214, 643, 413], [214, 644, 133], [214, 649, 15], [215, 216, 470], [215, 220, 470], [215, 224, 30], [215, 225, 96], [215, 226, 30], [215, 231, 30], [215, 234, 15], [215, 235, 30], [215, 236, 30], [215, 237, 457], [215, 238, 99], [215, 239, 30], [215, 244, 457], [215, 247, 539], [215, 248, 529], [215, 250, 30], [215, 253, 470], [215, 255, 529], [215, 256, 96], [215, 257, 457], [215, 259, 470], [215, 262, 30], [215, 263, 457], [215, 266, 30], [215, 267, 30], [215, 268, 470], [215, 272, 467], [215, 273, 99], [215, 274, 99], [215, 280, 30], [215, 282, 529], [215, 284, 470], [215, 290, 30], [215, 293, 30], [215, 294, 96], [215, 296, 97], [215, 298, 97], [215, 299, 96], [215, 300, 272], [215, 352, 96], [215, 353, 97], [215, 354, 96], [215, 357, 545], [215, 362, 30], [215, 366, 457], [215, 369, 15], [215, 376, 473], [215, 387, 470], [215, 389, 473], [215, 399, 30], [215, 403, 529], [215, 409, 39], [215, 424, 39], [215, 425, 545], [215, 428, 470], [215, 434, 15], [215, 436, 539], [215, 448, 545], [215, 449, 593], [215, 455, 457], [215, 464, 467], [215, 465, 467], [215, 466, 467], [215, 468, 272], [215, 469, 30], [215, 481, 529], [215, 483, 529], [215, 486, 470], [215, 487, 529], [215, 488, 99], [215, 489, 99], [215, 491, 467], [215, 502, 96], [215, 503, 593], [215, 505, 457], [215, 510, 99], [215, 511, 99], [215, 515, 457], [215, 516, 457], [215, 521, 467], [215, 522, 467], [215, 527, 529], [215, 528, 529], [215, 530, 470], [215, 538, 272], [215, 545, 39], [215, 547, 99], [215, 552, 272], [215, 553, 96], [215, 554, 15], [215, 555, 39], [215, 558, 457], [215, 559, 96], [215, 561, 97], [215, 567, 99], [215, 574, 470], [215, 575, 529], [215, 577, 467], [215, 579, 99], [215, 581, 467], [215, 586, 30], [215, 588, 99], [215, 589, 99], [215, 591, 457], [215, 595, 467], [215, 597, 529], [215, 598, 529], [215, 603, 97], [215, 604, 529], [215, 612, 470], [215, 620, 99], [215, 621, 15], [215, 628, 470], [215, 629, 529], [215, 635, 30], [215, 636, 467], [215, 637, 99], [215, 641, 96], [215, 642, 529], [215, 649, 96], [215, 712, 39], [216, 228, 470], [216, 229, 582], [216, 237, 531], [216, 238, 638], [216, 241, 470], [216, 244, 531], [216, 247, 626], [216, 248, 627], [216, 251, 626], [216, 255, 627], [216, 257, 531], [216, 260, 582], [216, 263, 531], [216, 264, 582], [216, 273, 638], [216, 274, 638], [216, 276, 582], [216, 282, 627], [216, 359, 470], [216, 366, 531], [216, 387, 149], [216, 395, 582], [216, 396, 582], [216, 403, 627], [216, 425, 458], [216, 426, 531], [216, 429, 582], [216, 436, 626], [216, 448, 458], [216, 453, 531], [216, 454, 531], [216, 455, 531], [216, 456, 531], [216, 457, 531], [216, 459, 462], [216, 460, 462], [216, 461, 462], [216, 462, 458], [216, 463, 462], [216, 481, 627], [216, 487, 627], [216, 488, 638], [216, 489, 638], [216, 492, 582], [216, 503, 449], [216, 505, 531], [216, 510, 638], [216, 511, 638], [216, 515, 531], [216, 516, 531], [216, 517, 531], [216, 527, 627], [216, 528, 627], [216, 537, 462], [216, 539, 470], [216, 540, 582], [216, 546, 626], [216, 547, 638], [216, 548, 470], [216, 556, 470], [216, 558, 531], [216, 567, 638], [216, 575, 627], [216, 579, 638], [216, 584, 582], [216, 588, 638], [216, 589, 638], [216, 591, 531], [216, 592, 582], [216, 597, 627], [216, 598, 627], [216, 601, 582], [216, 604, 627], [216, 608, 582], [216, 610, 462], [216, 616, 582], [216, 620, 638], [216, 623, 531], [216, 629, 627], [216, 632, 531], [216, 633, 582], [216, 637, 638], [216, 642, 627], [218, 275, 508], [218, 280, 641], [218, 282, 642], [218, 283, 508], [218, 286, 508], [218, 296, 31], [218, 297, 508], [218, 298, 31], [218, 355, 508], [218, 388, 508], [218, 394, 508], [218, 405, 508], [218, 406, 508], [218, 408, 508], [218, 410, 508], [218, 411, 508], [218, 412, 508], [218, 413, 508], [218, 414, 508], [218, 416, 508], [218, 417, 508], [218, 418, 508], [218, 419, 508], [218, 420, 508], [218, 421, 508], [218, 422, 508], [218, 423, 508], [218, 438, 508], [218, 512, 508], [218, 513, 508], [218, 514, 508], [218, 544, 508], [218, 557, 508], [218, 561, 31], [218, 580, 508], [218, 585, 508], [218, 603, 31], [218, 643, 508], [218, 648, 508], [219, 280, 641], [219, 282, 642], [219, 296, 31], [219, 298, 31], [219, 561, 31], [219, 603, 31], [220, 228, 470], [220, 241, 470], [220, 264, 551], [220, 283, 643], [220, 296, 10], [220, 298, 10], [220, 359, 470], [220, 387, 149], [220, 394, 643], [220, 395, 551], [220, 406, 643], [220, 410, 643], [220, 411, 643], [220, 412, 643], [220, 414, 643], [220, 416, 643], [220, 417, 643], [220, 418, 643], [220, 420, 643], [220, 421, 643], [220, 422, 643], [220, 425, 458], [220, 433, 551], [220, 448, 458], [220, 459, 462], [220, 460, 462], [220, 461, 462], [220, 462, 458], [220, 463, 462], [220, 503, 449], [220, 514, 643], [220, 532, 551], [220, 537, 462], [220, 539, 470], [220, 544, 643], [220, 548, 470], [220, 556, 470], [220, 558, 401], [220, 561, 10], [220, 580, 643], [220, 585, 643], [220, 591, 401], [220, 603, 10], [220, 610, 462], [221, 224, 479], [221, 362, 479], [221, 399, 479], [221, 469, 479], [221, 480, 533], [221, 586, 479], [221, 635, 479], [222, 280, 641], [222, 282, 642], [222, 292, 450], [222, 296, 31], [222, 298, 31], [222, 504, 567], [222, 561, 31], [222, 603, 31], [224, 228, 30], [224, 237, 456], [224, 238, 511], [224, 241, 96], [224, 242, 133], [224, 244, 133], [224, 247, 546], [224, 248, 64], [224, 251, 546], [224, 255, 64], [224, 257, 456], [224, 263, 456], [224, 264, 551], [224, 272, 15], [224, 273, 511], [224, 274, 511], [224, 278, 479], [224, 282, 64], [224, 283, 413], [224, 291, 15], [224, 296, 138], [224, 297, 413], [224, 298, 138], [224, 351, 96], [224, 353, 11], [224, 357, 15], [224, 359, 30], [224, 366, 456], [224, 394, 413], [224, 395, 551], [224, 397, 479], [224, 405, 413], [224, 406, 413], [224, 409, 473], [224, 410, 413], [224, 411, 413], [224, 412, 413], [224, 414, 413], [224, 416, 413], [224, 417, 133], [224, 418, 413], [224, 420, 413], [224, 421, 413], [224, 422, 413], [224, 425, 11], [224, 433, 551], [224, 436, 546], [224, 448, 11], [224, 455, 456], [224, 457, 456], [224, 470, 96], [224, 476, 479], [224, 481, 64], [224, 485, 479], [224, 488, 511], [224, 489, 511], [224, 499, 479], [224, 501, 479], [224, 505, 456], [224, 506, 479], [224, 510, 511], [224, 512, 413], [224, 514, 413], [224, 515, 456], [224, 516, 456], [224, 519, 15], [224, 527, 64], [224, 532, 551], [224, 539, 30], [224, 544, 413], [224, 545, 11], [224, 547, 511], [224, 548, 30], [224, 555, 15], [224, 556, 30], [224, 557, 413], [224, 558, 456], [224, 561, 502], [224, 562, 479], [224, 567, 511], [224, 579, 511], [224, 580, 413], [224, 585, 413], [224, 588, 511], [224, 589, 511], [224, 591, 456], [224, 598, 64], [224, 603, 294], [224, 604, 64], [224, 609, 479], [224, 620, 511], [224, 623, 456], [224, 629, 64], [224, 642, 64], [224, 643, 413], [224, 644, 133], [225, 228, 96], [225, 241, 96], [225, 242, 15], [225, 244, 15], [225, 272, 15], [225, 283, 413], [225, 291, 15], [225, 296, 11], [225, 297, 413], [225, 298, 11], [225, 351, 96], [225, 353, 11], [225, 357, 15], [225, 359, 96], [225, 394, 413], [225, 405, 413], [225, 406, 413], [225, 409, 473], [225, 410, 413], [225, 411, 413], [225, 412, 413], [225, 414, 413], [225, 416, 413], [225, 417, 15], [225, 418, 413], [225, 420, 413], [225, 421, 413], [225, 422, 413], [225, 425, 11], [225, 448, 11], [225, 470, 96], [225, 512, 413], [225, 514, 413], [225, 519, 15], [225, 539, 96], [225, 544, 413], [225, 545, 11], [225, 548, 96], [225, 555, 15], [225, 556, 96], [225, 557, 413], [225, 561, 11], [225, 580, 413], [225, 585, 413], [225, 603, 11], [225, 643, 413], [225, 644, 15], [226, 228, 30], [226, 237, 456], [226, 238, 511], [226, 241, 96], [226, 242, 133], [226, 244, 133], [226, 247, 546], [226, 248, 64], [226, 251, 546], [226, 255, 64], [226, 257, 456], [226, 263, 456], [226, 264, 41], [226, 272, 15], [226, 273, 511], [226, 274, 511], [226, 280, 641], [226, 282, 64], [226, 283, 413], [226, 291, 15], [226, 296, 138], [226, 297, 413], [226, 298, 138], [226, 351, 96], [226, 353, 11], [226, 357, 15], [226, 359, 30], [226, 366, 456], [226, 394, 413], [226, 395, 41], [226, 405, 413], [226, 406, 413], [226, 409, 473], [226, 410, 413], [226, 411, 413], [226, 412, 413], [226, 414, 413], [226, 416, 413], [226, 417, 133], [226, 418, 413], [226, 420, 413], [226, 421, 413], [226, 422, 413], [226, 425, 11], [226, 436, 546], [226, 448, 11], [226, 455, 456], [226, 457, 456], [226, 470, 96], [226, 481, 64], [226, 488, 511], [226, 489, 511], [226, 505, 456], [226, 510, 511], [226, 512, 413], [226, 514, 413], [226, 515, 456], [226, 516, 456], [226, 519, 15], [226, 527, 64], [226, 539, 30], [226, 544, 413], [226, 545, 11], [226, 547, 511], [226, 548, 30], [226, 555, 15], [226, 556, 30], [226, 557, 413], [226, 558, 456], [226, 561, 502], [226, 567, 511], [226, 579, 511], [226, 580, 413], [226, 585, 413], [226, 588, 511], [226, 589, 511], [226, 591, 456], [226, 598, 64], [226, 603, 294], [226, 604, 64], [226, 620, 511], [226, 623, 456], [226, 629, 64], [226, 642, 64], [226, 643, 413], [226, 644, 133], [227, 275, 639], [227, 292, 647], [227, 296, 448], [227, 298, 448], [227, 353, 448], [227, 357, 73], [227, 425, 73], [227, 448, 73], [227, 450, 647], [227, 459, 460], [227, 461, 460], [227, 463, 460], [227, 537, 460], [227, 545, 73], [227, 555, 73], [227, 561, 448], [227, 603, 448], [227, 610, 460], [228, 231, 30], [228, 235, 30], [228, 236, 30], [228, 237, 457], [228, 238, 99], [228, 239, 30], [228, 244, 457], [228, 247, 539], [228, 250, 30], [228, 253, 470], [228, 256, 96], [228, 257, 457], [228, 259, 470], [228, 262, 30], [228, 263, 457], [228, 266, 30], [228, 267, 30], [228, 268, 470], [228, 273, 99], [228, 274, 99], [228, 280, 30], [228, 284, 470], [228, 290, 30], [228, 293, 30], [228, 294, 96], [228, 296, 97], [228, 298, 97], [228, 299, 96], [228, 352, 96], [228, 353, 97], [228, 354, 96], [228, 357, 545], [228, 362, 30], [228, 366, 457], [228, 387, 470], [228, 399, 30], [228, 409, 39], [228, 424, 39], [228, 425, 545], [228, 428, 470], [228, 436, 539], [228, 448, 545], [228, 455, 457], [228, 469, 30], [228, 486, 470], [228, 488, 99], [228, 489, 99], [228, 502, 96], [228, 505, 457], [228, 510, 99], [228, 511, 99], [228, 515, 457], [228, 516, 457], [228, 530, 470], [228, 545, 39], [228, 547, 99], [228, 553, 96], [228, 555, 39], [228, 558, 457], [228, 559, 96], [228, 561, 97], [228, 567, 99], [228, 574, 470], [228, 579, 99], [228, 586, 30], [228, 588, 99], [228, 589, 99], [228, 591, 457], [228, 603, 97], [228, 612, 470], [228, 620, 99], [228, 628, 470], [228, 635, 30], [228, 637, 99], [228, 641, 96], [228, 649, 96], [228, 712, 39], [229, 234, 582], [229, 239, 582], [229, 243, 582], [229, 248, 483], [229, 249, 582], [229, 251, 582], [229, 252, 582], [229, 253, 582], [229, 255, 483], [229, 260, 582], [229, 264, 2], [229, 266, 582], [229, 277, 633], [229, 280, 582], [229, 282, 483], [229, 299, 495], [229, 325, 672], [229, 352, 582], [229, 363, 582], [229, 384, 483], [229, 395, 2], [229, 403, 483], [229, 404, 483], [229, 428, 582], [229, 429, 582], [229, 430, 582], [229, 431, 582], [229, 432, 582], [229, 433, 582], [229, 434, 582], [229, 435, 582], [229, 481, 483], [229, 487, 483], [229, 494, 582], [229, 496, 483], [229, 527, 483], [229, 528, 483], [229, 530, 582], [229, 541, 483], [229, 574, 582], [229, 575, 483], [229, 587, 483], [229, 592, 582], [229, 597, 483], [229, 598, 483], [229, 600, 582], [229, 604, 483], [229, 607, 483], [229, 612, 582], [229, 621, 582], [229, 622, 582], [229, 625, 582], [229, 626, 582], [229, 628, 582], [229, 629, 483], [229, 631, 582], [229, 635, 582], [229, 641, 582], [229, 642, 483], [229, 649, 495], [229, 683, 672], [230, 248, 617], [230, 252, 617], [230, 255, 617], [230, 275, 438], [230, 282, 617], [230, 283, 438], [230, 286, 438], [230, 297, 438], [230, 355, 438], [230, 384, 617], [230, 394, 438], [230, 404, 617], [230, 405, 438], [230, 406, 438], [230, 410, 438], [230, 411, 438], [230, 412, 438], [230, 413, 438], [230, 414, 438], [230, 416, 438], [230, 417, 438], [230, 418, 438], [230, 420, 438], [230, 421, 438], [230, 422, 438], [230, 481, 617], [230, 488, 440], [230, 492, 440], [230, 494, 440], [230, 496, 617], [230, 512, 438], [230, 514, 438], [230, 527, 617], [230, 528, 617], [230, 541, 617], [230, 544, 438], [230, 557, 438], [230, 580, 438], [230, 585, 438], [230, 587, 617], [230, 597, 617], [230, 598, 617], [230, 604, 617], [230, 607, 617], [230, 629, 617], [230, 642, 617], [230, 643, 438], [231, 237, 456], [231, 238, 511], [231, 241, 96], [231, 242, 133], [231, 244, 133], [231, 247, 546], [231, 248, 64], [231, 251, 546], [231, 255, 64], [231, 257, 456], [231, 263, 456], [231, 264, 551], [231, 272, 15], [231, 273, 511], [231, 274, 511], [231, 282, 64], [231, 283, 413], [231, 291, 15], [231, 296, 138], [231, 297, 413], [231, 298, 138], [231, 351, 96], [231, 353, 11], [231, 357, 15], [231, 359, 30], [231, 366, 456], [231, 394, 413], [231, 395, 551], [231, 405, 413], [231, 406, 413], [231, 409, 473], [231, 410, 413], [231, 411, 413], [231, 412, 413], [231, 414, 413], [231, 416, 413], [231, 417, 133], [231, 418, 413], [231, 420, 413], [231, 421, 413], [231, 422, 413], [231, 425, 11], [231, 433, 551], [231, 436, 546], [231, 448, 11], [231, 455, 456], [231, 457, 456], [231, 470, 96], [231, 481, 64], [231, 488, 511], [231, 489, 511], [231, 505, 456], [231, 510, 511], [231, 512, 413], [231, 514, 413], [231, 515, 456], [231, 516, 456], [231, 519, 15], [231, 527, 64], [231, 532, 551], [231, 539, 30], [231, 544, 413], [231, 545, 11], [231, 547, 511], [231, 548, 30], [231, 555, 15], [231, 556, 30], [231, 557, 413], [231, 558, 456], [231, 561, 502], [231, 567, 511], [231, 579, 511], [231, 580, 413], [231, 585, 413], [231, 588, 511], [231, 589, 511], [231, 591, 456], [231, 598, 64], [231, 603, 294], [231, 604, 64], [231, 620, 511], [231, 623, 456], [231, 629, 64], [231, 642, 64], [231, 643, 413], [231, 644, 133], [232, 280, 641], [232, 282, 642], [232, 292, 450], [232, 296, 31], [232, 298, 31], [232, 504, 567], [232, 561, 31], [232, 603, 31], [233, 264, 551], [233, 280, 641], [233, 296, 10], [233, 298, 10], [233, 395, 551], [233, 433, 551], [233, 532, 551], [233, 561, 10], [233, 603, 10], [234, 237, 531], [234, 238, 638], [234, 242, 15], [234, 244, 15], [234, 248, 627], [234, 255, 627], [234, 257, 531], [234, 260, 582], [234, 263, 531], [234, 264, 551], [234, 272, 15], [234, 273, 638], [234, 274, 638], [234, 276, 582], [234, 282, 627], [234, 291, 15], [234, 296, 11], [234, 298, 11], [234, 353, 11], [234, 357, 15], [234, 366, 531], [234, 395, 551], [234, 396, 582], [234, 403, 627], [234, 409, 473], [234, 417, 15], [234, 425, 11], [234, 426, 531], [234, 429, 582], [234, 433, 551], [234, 448, 11], [234, 453, 531], [234, 454, 531], [234, 455, 531], [234, 456, 531], [234, 457, 531], [234, 481, 627], [234, 487, 627], [234, 488, 638], [234, 489, 638], [234, 492, 582], [234, 505, 531], [234, 510, 638], [234, 511, 638], [234, 515, 531], [234, 516, 531], [234, 517, 531], [234, 519, 15], [234, 527, 627], [234, 528, 627], [234, 532, 551], [234, 540, 582], [234, 545, 11], [234, 547, 638], [234, 555, 15], [234, 558, 531], [234, 561, 11], [234, 567, 638], [234, 575, 627], [234, 579, 638], [234, 584, 582], [234, 588, 638], [234, 589, 638], [234, 591, 531], [234, 592, 582], [234, 597, 627], [234, 598, 627], [234, 601, 582], [234, 603, 11], [234, 604, 627], [234, 608, 582], [234, 616, 582], [234, 620, 638], [234, 623, 531], [234, 629, 627], [234, 632, 531], [234, 633, 582], [234, 637, 638], [234, 642, 627], [234, 644, 15], [235, 237, 456], [235, 238, 511], [235, 241, 96], [235, 242, 133], [235, 244, 133], [235, 247, 546], [235, 248, 64], [235, 251, 546], [235, 255, 64], [235, 257, 456], [235, 263, 456], [235, 264, 41], [235, 272, 15], [235, 273, 511], [235, 274, 511], [235, 282, 64], [235, 283, 413], [235, 291, 15], [235, 296, 138], [235, 297, 413], [235, 298, 138], [235, 351, 96], [235, 353, 11], [235, 357, 15], [235, 359, 30], [235, 366, 456], [235, 394, 413], [235, 395, 41], [235, 405, 413], [235, 406, 413], [235, 409, 473], [235, 410, 413], [235, 411, 413], [235, 412, 413], [235, 414, 413], [235, 416, 413], [235, 417, 133], [235, 418, 413], [235, 420, 413], [235, 421, 413], [235, 422, 413], [235, 425, 11], [235, 436, 546], [235, 448, 11], [235, 455, 456], [235, 457, 456], [235, 470, 96], [235, 481, 64], [235, 488, 511], [235, 489, 511], [235, 505, 456], [235, 510, 511], [235, 512, 413], [235, 514, 413], [235, 515, 456], [235, 516, 456], [235, 519, 15], [235, 527, 64], [235, 539, 30], [235, 544, 413], [235, 545, 11], [235, 547, 511], [235, 548, 30], [235, 555, 15], [235, 556, 30], [235, 557, 413], [235, 558, 456], [235, 561, 502], [235, 567, 511], [235, 579, 511], [235, 580, 413], [235, 585, 413], [235, 588, 511], [235, 589, 511], [235, 591, 456], [235, 598, 64], [235, 603, 294], [235, 604, 64], [235, 620, 511], [235, 623, 456], [235, 629, 64], [235, 642, 64], [235, 643, 413], [235, 644, 133], [236, 237, 456], [236, 238, 511], [236, 241, 96], [236, 242, 133], [236, 244, 133], [236, 247, 546], [236, 248, 64], [236, 251, 546], [236, 255, 64], [236, 257, 456], [236, 263, 456], [236, 264, 551], [236, 272, 15], [236, 273, 511], [236, 274, 511], [236, 282, 64], [236, 283, 413], [236, 291, 15], [236, 296, 138], [236, 297, 413], [236, 298, 138], [236, 351, 96], [236, 353, 11], [236, 357, 15], [236, 359, 30], [236, 366, 456], [236, 394, 413], [236, 395, 551], [236, 405, 413], [236, 406, 413], [236, 409, 473], [236, 410, 413], [236, 411, 413], [236, 412, 413], [236, 414, 413], [236, 416, 413], [236, 417, 133], [236, 418, 413], [236, 420, 413], [236, 421, 413], [236, 422, 413], [236, 425, 11], [236, 433, 551], [236, 436, 546], [236, 448, 11], [236, 455, 456], [236, 457, 456], [236, 470, 96], [236, 481, 64], [236, 488, 511], [236, 489, 511], [236, 505, 456], [236, 510, 511], [236, 512, 413], [236, 514, 413], [236, 515, 456], [236, 516, 456], [236, 519, 15], [236, 527, 64], [236, 532, 551], [236, 539, 30], [236, 544, 413], [236, 545, 11], [236, 547, 511], [236, 548, 30], [236, 555, 15], [236, 556, 30], [236, 557, 413], [236, 558, 456], [236, 561, 502], [236, 567, 511], [236, 579, 511], [236, 580, 413], [236, 585, 413], [236, 588, 511], [236, 589, 511], [236, 591, 456], [236, 598, 64], [236, 603, 294], [236, 604, 64], [236, 620, 511], [236, 623, 456], [236, 629, 64], [236, 642, 64], [236, 643, 413], [236, 644, 133], [237, 239, 531], [237, 242, 244], [237, 243, 531], [237, 249, 531], [237, 250, 456], [237, 251, 531], [237, 252, 531], [237, 253, 531], [237, 256, 456], [237, 260, 531], [237, 262, 456], [237, 266, 531], [237, 267, 456], [237, 280, 531], [237, 290, 456], [237, 293, 456], [237, 294, 456], [237, 296, 426], [237, 298, 426], [237, 299, 531], [237, 352, 531], [237, 353, 426], [237, 354, 456], [237, 357, 426], [237, 359, 457], [237, 362, 456], [237, 363, 531], [237, 395, 531], [237, 399, 456], [237, 409, 426], [237, 417, 244], [237, 424, 426], [237, 425, 426], [237, 428, 531], [237, 429, 531], [237, 430, 531], [237, 431, 531], [237, 432, 531], [237, 433, 531], [237, 434, 531], [237, 435, 531], [237, 448, 426], [237, 449, 518], [237, 469, 456], [237, 494, 531], [237, 503, 518], [237, 530, 531], [237, 532, 531], [237, 539, 457], [237, 545, 426], [237, 548, 457], [237, 551, 531], [237, 553, 456], [237, 555, 426], [237, 556, 457], [237, 559, 456], [237, 561, 426], [237, 574, 531], [237, 582, 531], [237, 586, 456], [237, 592, 531], [237, 593, 518], [237, 594, 531], [237, 600, 531], [237, 603, 426], [237, 612, 531], [237, 618, 531], [237, 621, 531], [237, 622, 531], [237, 625, 531], [237, 626, 531], [237, 627, 531], [237, 628, 531], [237, 631, 531], [237, 635, 531], [237, 638, 531], [237, 641, 531], [237, 644, 244], [237, 649, 531], [237, 712, 426], [238, 239, 638], [238, 241, 99], [238, 243, 638], [238, 248, 487], [238, 249, 638], [238, 250, 511], [238, 251, 638], [238, 252, 638], [238, 253, 638], [238, 255, 487], [238, 256, 511], [238, 260, 638], [238, 262, 511], [238, 266, 638], [238, 267, 511], [238, 280, 638], [238, 282, 487], [238, 285, 620], [238, 290, 511], [238, 293, 511], [238, 294, 511], [238, 296, 571], [238, 298, 571], [238, 299, 638], [238, 351, 99], [238, 352, 638], [238, 353, 571], [238, 354, 511], [238, 357, 571], [238, 359, 99], [238, 362, 511], [238, 363, 638], [238, 368, 99], [238, 381, 620], [238, 383, 571], [238, 386, 571], [238, 395, 638], [238, 399, 511], [238, 403, 487], [238, 409, 571], [238, 424, 571], [238, 425, 571], [238, 426, 571], [238, 428, 638], [238, 429, 638], [238, 430, 638], [238, 431, 638], [238, 432, 638], [238, 433, 638], [238, 434, 638], [238, 435, 638], [238, 443, 571], [238, 448, 571], [238, 469, 511], [238, 470, 99], [238, 475, 620], [238, 481, 487], [238, 494, 638], [238, 502, 511], [238, 527, 487], [238, 528, 487], [238, 530, 638], [238, 536, 620], [238, 539, 99], [238, 545, 99], [238, 548, 228], [238, 553, 511], [238, 555, 571], [238, 556, 228], [238, 559, 511], [238, 561, 571], [238, 569, 620], [238, 574, 638], [238, 586, 511], [238, 590, 620], [238, 592, 638], [238, 596, 99], [238, 597, 487], [238, 598, 487], [238, 600, 638], [238, 603, 571], [238, 604, 487], [238, 612, 638], [238, 621, 638], [238, 622, 638], [238, 625, 638], [238, 626, 638], [238, 628, 638], [238, 629, 487], [238, 631, 638], [238, 635, 638], [238, 641, 638], [238, 642, 487], [238, 649, 638], [238, 712, 571], [239, 241, 96], [239, 242, 133], [239, 244, 133], [239, 247, 546], [239, 248, 627], [239, 251, 546], [239, 255, 627], [239, 257, 531], [239, 260, 582], [239, 263, 531], [239, 264, 551], [239, 272, 15], [239, 273, 638], [239, 274, 638], [239, 276, 582], [239, 282, 627], [239, 283, 413], [239, 291, 15], [239, 296, 138], [239, 297, 413], [239, 298, 138], [239, 351, 96], [239, 353, 11], [239, 357, 15], [239, 359, 30], [239, 366, 531], [239, 394, 413], [239, 395, 551], [239, 396, 582], [239, 403, 627], [239, 405, 413], [239, 406, 413], [239, 409, 473], [239, 410, 413], [239, 411, 413], [239, 412, 413], [239, 414, 413], [239, 416, 413], [239, 417, 133], [239, 418, 413], [239, 420, 413], [239, 421, 413], [239, 422, 413], [239, 425, 11], [239, 426, 531], [239, 429, 582], [239, 433, 551], [239, 436, 546], [239, 448, 11], [239, 453, 531], [239, 454, 531], [239, 455, 531], [239, 456, 531], [239, 457, 531], [239, 470, 96], [239, 481, 627], [239, 487, 627], [239, 488, 638], [239, 489, 638], [239, 492, 582], [239, 505, 531], [239, 510, 638], [239, 511, 638], [239, 512, 413], [239, 514, 413], [239, 515, 531], [239, 516, 531], [239, 517, 531], [239, 519, 15], [239, 527, 627], [239, 528, 627], [239, 532, 551], [239, 539, 30], [239, 540, 582], [239, 544, 413], [239, 545, 11], [239, 546, 626], [239, 547, 638], [239, 548, 30], [239, 555, 15], [239, 556, 30], [239, 557, 413], [239, 558, 531], [239, 561, 502], [239, 567, 638], [239, 575, 627], [239, 579, 638], [239, 580, 413], [239, 584, 582], [239, 585, 413], [239, 588, 638], [239, 589, 638], [239, 591, 531], [239, 592, 582], [239, 597, 627], [239, 598, 627], [239, 601, 582], [239, 603, 294], [239, 604, 627], [239, 608, 582], [239, 616, 582], [239, 620, 638], [239, 623, 531], [239, 629, 627], [239, 632, 531], [239, 633, 582], [239, 637, 638], [239, 642, 627], [239, 643, 413], [239, 644, 133], [240, 280, 641], [240, 282, 642], [240, 292, 450], [240, 296, 31], [240, 298, 31], [240, 504, 567], [240, 561, 31], [240, 603, 31], [241, 250, 96], [241, 253, 470], [241, 256, 96], [241, 259, 470], [241, 262, 96], [241, 266, 96], [241, 267, 96], [241, 268, 470], [241, 273, 99], [241, 274, 99], [241, 280, 96], [241, 284, 470], [241, 290, 96], [241, 293, 96], [241, 294, 96], [241, 296, 97], [241, 298, 97], [241, 299, 96], [241, 352, 96], [241, 353, 97], [241, 354, 96], [241, 357, 545], [241, 362, 96], [241, 387, 470], [241, 399, 96], [241, 409, 39], [241, 424, 39], [241, 425, 545], [241, 428, 470], [241, 448, 545], [241, 469, 96], [241, 486, 470], [241, 488, 99], [241, 489, 99], [241, 502, 96], [241, 510, 99], [241, 511, 99], [241, 530, 470], [241, 545, 39], [241, 547, 99], [241, 553, 96], [241, 555, 39], [241, 559, 96], [241, 561, 97], [241, 567, 99], [241, 574, 470], [241, 579, 99], [241, 586, 96], [241, 588, 99], [241, 589, 99], [241, 603, 97], [241, 612, 470], [241, 620, 99], [241, 628, 470], [241, 635, 96], [241, 637, 99], [241, 641, 96], [241, 649, 96], [241, 712, 39], [242, 248, 529], [242, 250, 133], [242, 255, 529], [242, 256, 15], [242, 257, 244], [242, 262, 133], [242, 263, 244], [242, 266, 133], [242, 267, 133], [242, 272, 467], [242, 273, 157], [242, 274, 157], [242, 280, 133], [242, 282, 529], [242, 290, 15], [242, 292, 450], [242, 293, 15], [242, 294, 15], [242, 299, 15], [242, 300, 272], [242, 352, 15], [242, 354, 15], [242, 362, 133], [242, 366, 244], [242, 369, 15], [242, 376, 473], [242, 389, 473], [242, 399, 133], [242, 403, 529], [242, 434, 15], [242, 449, 593], [242, 464, 467], [242, 465, 467], [242, 466, 467], [242, 468, 272], [242, 469, 133], [242, 481, 529], [242, 483, 529], [242, 487, 529], [242, 488, 157], [242, 491, 467], [242, 502, 15], [242, 503, 593], [242, 504, 567], [242, 505, 244], [242, 516, 244], [242, 521, 467], [242, 522, 467], [242, 527, 529], [242, 528, 529], [242, 538, 272], [242, 547, 157], [242, 548, 154], [242, 552, 272], [242, 553, 15], [242, 554, 15], [242, 556, 215], [242, 558, 244], [242, 559, 15], [242, 575, 529], [242, 577, 467], [242, 581, 467], [242, 586, 133], [242, 589, 157], [242, 591, 244], [242, 595, 467], [242, 597, 529], [242, 598, 529], [242, 604, 529], [242, 621, 15], [242, 629, 529], [242, 635, 133], [242, 636, 467], [242, 641, 15], [242, 642, 529], [242, 649, 15], [243, 244, 531], [243, 247, 431], [243, 248, 627], [243, 251, 626], [243, 255, 627], [243, 257, 531], [243, 260, 582], [243, 263, 531], [243, 264, 582], [243, 273, 638], [243, 274, 638], [243, 275, 639], [243, 276, 582], [243, 282, 627], [243, 292, 647], [243, 296, 448], [243, 298, 448], [243, 353, 448], [243, 357, 73], [243, 366, 531], [243, 395, 582], [243, 396, 582], [243, 403, 627], [243, 425, 73], [243, 426, 531], [243, 429, 582], [243, 436, 431], [243, 448, 73], [243, 450, 647], [243, 453, 531], [243, 454, 531], [243, 455, 531], [243, 456, 531], [243, 457, 531], [243, 459, 460], [243, 461, 460], [243, 463, 460], [243, 481, 627], [243, 487, 627], [243, 488, 638], [243, 489, 638], [243, 492, 582], [243, 505, 531], [243, 510, 638], [243, 511, 638], [243, 515, 531], [243, 516, 531], [243, 517, 531], [243, 527, 627], [243, 528, 627], [243, 537, 460], [243, 540, 582], [243, 545, 73], [243, 546, 626], [243, 547, 638], [243, 555, 73], [243, 558, 531], [243, 561, 448], [243, 567, 638], [243, 575, 627], [243, 579, 638], [243, 584, 582], [243, 588, 638], [243, 589, 638], [243, 591, 531], [243, 592, 582], [243, 597, 627], [243, 598, 627], [243, 601, 582], [243, 603, 448], [243, 604, 627], [243, 608, 582], [243, 610, 460], [243, 616, 582], [243, 620, 638], [243, 623, 531], [243, 629, 627], [243, 632, 531], [243, 633, 582], [243, 637, 638], [243, 642, 627], [244, 248, 529], [244, 249, 531], [244, 250, 133], [244, 251, 531], [244, 252, 531], [244, 253, 531], [244, 255, 529], [244, 256, 15], [244, 260, 531], [244, 262, 133], [244, 266, 133], [244, 267, 133], [244, 272, 467], [244, 280, 133], [244, 282, 529], [244, 290, 15], [244, 293, 15], [244, 294, 15], [244, 296, 426], [244, 298, 426], [244, 299, 15], [244, 300, 272], [244, 352, 15], [244, 353, 426], [244, 354, 15], [244, 357, 426], [244, 359, 457], [244, 362, 133], [244, 363, 531], [244, 369, 15], [244, 376, 473], [244, 389, 473], [244, 395, 531], [244, 399, 133], [244, 403, 529], [244, 409, 426], [244, 424, 426], [244, 425, 426], [244, 428, 531], [244, 429, 531], [244, 430, 531], [244, 431, 531], [244, 432, 531], [244, 433, 531], [244, 434, 15], [244, 435, 531], [244, 448, 426], [244, 449, 518], [244, 464, 467], [244, 465, 467], [244, 466, 467], [244, 468, 272], [244, 469, 133], [244, 481, 529], [244, 483, 529], [244, 487, 529], [244, 491, 467], [244, 494, 531], [244, 502, 15], [244, 503, 518], [244, 521, 467], [244, 522, 467], [244, 527, 529], [244, 528, 529], [244, 530, 531], [244, 532, 531], [244, 538, 272], [244, 539, 457], [244, 545, 426], [244, 548, 457], [244, 551, 531], [244, 552, 272], [244, 553, 15], [244, 554, 15], [244, 555, 426], [244, 556, 457], [244, 559, 15], [244, 561, 426], [244, 574, 531], [244, 575, 529], [244, 577, 467], [244, 581, 467], [244, 582, 531], [244, 586, 133], [244, 592, 531], [244, 593, 518], [244, 594, 531], [244, 595, 467], [244, 597, 529], [244, 598, 529], [244, 600, 531], [244, 603, 426], [244, 604, 529], [244, 612, 531], [244, 618, 531], [244, 621, 15], [244, 622, 531], [244, 625, 531], [244, 626, 531], [244, 627, 531], [244, 628, 531], [244, 629, 529], [244, 631, 531], [244, 635, 133], [244, 636, 467], [244, 638, 531], [244, 641, 15], [244, 642, 529], [244, 649, 15], [244, 712, 426], [245, 280, 641], [245, 282, 642], [245, 292, 450], [245, 296, 31], [245, 298, 31], [245, 504, 567], [245, 561, 31], [245, 603, 31], [246, 280, 641], [246, 282, 642], [246, 296, 31], [246, 298, 31], [246, 561, 31], [246, 603, 31], [247, 248, 404], [247, 250, 546], [247, 251, 626], [247, 252, 404], [247, 253, 431], [247, 255, 404], [247, 256, 546], [247, 260, 431], [247, 262, 546], [247, 266, 546], [247, 267, 546], [247, 275, 438], [247, 280, 546], [247, 282, 404], [247, 283, 542], [247, 286, 438], [247, 290, 546], [247, 293, 546], [247, 294, 546], [247, 297, 438], [247, 299, 546], [247, 354, 546], [247, 355, 438], [247, 362, 546], [247, 384, 404], [247, 394, 542], [247, 395, 431], [247, 399, 546], [247, 404, 230], [247, 405, 438], [247, 406, 542], [247, 410, 542], [247, 411, 542], [247, 412, 542], [247, 413, 438], [247, 414, 542], [247, 416, 542], [247, 417, 542], [247, 418, 542], [247, 420, 542], [247, 421, 542], [247, 422, 542], [247, 428, 431], [247, 429, 431], [247, 431, 251], [247, 432, 431], [247, 435, 626], [247, 469, 546], [247, 481, 404], [247, 488, 440], [247, 492, 440], [247, 494, 440], [247, 496, 404], [247, 512, 438], [247, 514, 542], [247, 527, 404], [247, 528, 617], [247, 530, 431], [247, 541, 404], [247, 544, 542], [247, 548, 539], [247, 556, 539], [247, 557, 438], [247, 574, 431], [247, 580, 542], [247, 585, 542], [247, 586, 546], [247, 587, 404], [247, 592, 431], [247, 597, 617], [247, 598, 404], [247, 600, 431], [247, 604, 404], [247, 607, 404], [247, 612, 431], [247, 628, 431], [247, 629, 404], [247, 635, 546], [247, 642, 404], [247, 643, 542], [248, 249, 627], [248, 250, 64], [248, 251, 627], [248, 252, 627], [248, 253, 627], [248, 256, 64], [248, 260, 627], [248, 262, 64], [248, 264, 483], [248, 266, 627], [248, 267, 64], [248, 272, 529], [248, 273, 487], [248, 274, 487], [248, 275, 423], [248, 280, 627], [248, 283, 423], [248, 286, 423], [248, 290, 64], [248, 291, 529], [248, 293, 64], [248, 294, 64], [248, 297, 423], [248, 299, 627], [248, 352, 627], [248, 354, 64], [248, 355, 423], [248, 357, 529], [248, 362, 64], [248, 363, 627], [248, 394, 423], [248, 395, 627], [248, 396, 483], [248, 399, 64], [248, 405, 423], [248, 406, 423], [248, 409, 529], [248, 410, 423], [248, 411, 423], [248, 412, 423], [248, 413, 423], [248, 414, 423], [248, 416, 423], [248, 417, 529], [248, 418, 423], [248, 420, 423], [248, 421, 423], [248, 422, 423], [248, 428, 627], [248, 429, 627], [248, 430, 627], [248, 431, 627], [248, 432, 627], [248, 433, 627], [248, 434, 627], [248, 435, 627], [248, 436, 404], [248, 438, 423], [248, 439, 617], [248, 469, 64], [248, 473, 529], [248, 488, 487], [248, 489, 487], [248, 494, 627], [248, 507, 617], [248, 510, 487], [248, 511, 487], [248, 512, 423], [248, 514, 423], [248, 519, 529], [248, 530, 627], [248, 540, 483], [248, 542, 230], [248, 543, 230], [248, 544, 423], [248, 546, 404], [248, 547, 487], [248, 553, 64], [248, 555, 529], [248, 557, 423], [248, 559, 64], [248, 567, 487], [248, 574, 627], [248, 579, 487], [248, 580, 423], [248, 582, 627], [248, 585, 423], [248, 586, 64], [248, 588, 487], [248, 589, 487], [248, 592, 627], [248, 600, 627], [248, 601, 483], [248, 608, 483], [248, 612, 627], [248, 616, 483], [248, 620, 487], [248, 621, 627], [248, 622, 627], [248, 625, 627], [248, 626, 627], [248, 628, 627], [248, 631, 627], [248, 633, 483], [248, 635, 627], [248, 637, 487], [248, 638, 627], [248, 641, 627], [248, 643, 423], [248, 644, 529], [248, 648, 423], [248, 649, 627], [249, 255, 627], [249, 257, 531], [249, 260, 582], [249, 263, 531], [249, 264, 582], [249, 273, 638], [249, 274, 638], [249, 275, 639], [249, 276, 582], [249, 282, 627], [249, 292, 647], [249, 296, 448], [249, 298, 448], [249, 353, 448], [249, 357, 73], [249, 366, 531], [249, 395, 582], [249, 396, 582], [249, 403, 627], [249, 425, 73], [249, 426, 531], [249, 429, 582], [249, 448, 73], [249, 450, 647], [249, 453, 531], [249, 454, 531], [249, 455, 531], [249, 456, 531], [249, 457, 531], [249, 481, 627], [249, 487, 627], [249, 488, 638], [249, 489, 638], [249, 492, 582], [249, 505, 531], [249, 510, 638], [249, 511, 638], [249, 515, 531], [249, 516, 531], [249, 517, 531], [249, 527, 627], [249, 528, 627], [249, 540, 582], [249, 545, 73], [249, 547, 638], [249, 555, 73], [249, 558, 531], [249, 561, 448], [249, 567, 638], [249, 575, 627], [249, 579, 638], [249, 584, 582], [249, 588, 638], [249, 589, 638], [249, 591, 531], [249, 592, 582], [249, 597, 627], [249, 598, 627], [249, 601, 582], [249, 603, 448], [249, 604, 627], [249, 608, 582], [249, 616, 582], [249, 620, 638], [249, 623, 531], [249, 629, 627], [249, 632, 531], [249, 633, 582], [249, 637, 638], [249, 642, 627], [250, 251, 546], [250, 255, 64], [250, 257, 456], [250, 263, 456], [250, 264, 41], [250, 272, 15], [250, 273, 511], [250, 274, 511], [250, 275, 639], [250, 282, 64], [250, 283, 413], [250, 291, 15], [250, 296, 138], [250, 297, 413], [250, 298, 138], [250, 351, 96], [250, 353, 11], [250, 357, 15], [250, 359, 30], [250, 366, 456], [250, 394, 413], [250, 395, 41], [250, 405, 413], [250, 406, 413], [250, 409, 473], [250, 410, 413], [250, 411, 413], [250, 412, 413], [250, 414, 413], [250, 416, 413], [250, 417, 133], [250, 418, 413], [250, 420, 413], [250, 421, 413], [250, 422, 413], [250, 425, 11], [250, 436, 546], [250, 448, 11], [250, 455, 456], [250, 457, 456], [250, 470, 96], [250, 481, 64], [250, 488, 511], [250, 489, 511], [250, 505, 456], [250, 510, 511], [250, 512, 413], [250, 514, 413], [250, 515, 456], [250, 516, 456], [250, 519, 15], [250, 527, 64], [250, 539, 30], [250, 544, 413], [250, 545, 11], [250, 547, 511], [250, 548, 30], [250, 555, 15], [250, 556, 30], [250, 557, 413], [250, 558, 456], [250, 561, 502], [250, 567, 511], [250, 579, 511], [250, 580, 413], [250, 585, 413], [250, 588, 511], [250, 589, 511], [250, 591, 456], [250, 598, 64], [250, 603, 294], [250, 604, 64], [250, 620, 511], [250, 623, 456], [250, 629, 64], [250, 642, 64], [250, 643, 413], [250, 644, 133], [251, 251, 626], [251, 252, 404], [251, 253, 626], [251, 255, 627], [251, 256, 546], [251, 257, 531], [251, 260, 582], [251, 262, 546], [251, 263, 531], [251, 264, 582], [251, 266, 546], [251, 267, 546], [251, 273, 638], [251, 274, 638], [251, 275, 438], [251, 276, 582], [251, 280, 546], [251, 282, 627], [251, 283, 542], [251, 286, 438], [251, 290, 546], [251, 293, 546], [251, 294, 546], [251, 297, 438], [251, 299, 546], [251, 354, 546], [251, 355, 438], [251, 362, 546], [251, 366, 531], [251, 384, 404], [251, 394, 542], [251, 395, 582], [251, 396, 582], [251, 399, 546], [251, 403, 627], [251, 404, 230], [251, 405, 438], [251, 406, 542], [251, 410, 542], [251, 411, 542], [251, 412, 542], [251, 413, 438], [251, 414, 542], [251, 416, 542], [251, 417, 542], [251, 418, 542], [251, 420, 542], [251, 421, 542], [251, 422, 542], [251, 426, 531], [251, 428, 626], [251, 429, 582], [251, 431, 626], [251, 432, 626], [251, 435, 626], [251, 436, 626], [251, 453, 531], [251, 454, 531], [251, 455, 531], [251, 456, 531], [251, 457, 531], [251, 469, 546], [251, 481, 627], [251, 487, 627], [251, 488, 638], [251, 489, 638], [251, 492, 582], [251, 494, 440], [251, 496, 404], [251, 505, 531], [251, 510, 638], [251, 511, 638], [251, 512, 438], [251, 514, 542], [251, 515, 531], [251, 516, 531], [251, 517, 531], [251, 527, 627], [251, 528, 627], [251, 530, 626], [251, 540, 582], [251, 541, 404], [251, 544, 542], [251, 546, 626], [251, 547, 638], [251, 557, 438], [251, 558, 531], [251, 567, 638], [251, 574, 626], [251, 575, 627], [251, 579, 638], [251, 580, 542], [251, 584, 582], [251, 585, 542], [251, 586, 546], [251, 587, 404], [251, 588, 638], [251, 589, 638], [251, 591, 531], [251, 592, 582], [251, 597, 627], [251, 598, 627], [251, 600, 626], [251, 601, 582], [251, 604, 627], [251, 607, 404], [251, 608, 582], [251, 612, 626], [251, 616, 582], [251, 620, 638], [251, 623, 531], [251, 628, 626], [251, 629, 627], [251, 632, 531], [251, 633, 582], [251, 635, 546], [251, 637, 638], [251, 642, 627], [251, 643, 542], [252, 253, 483], [252, 255, 627], [252, 257, 531], [252, 260, 582], [252, 263, 531], [252, 264, 582], [252, 273, 638], [252, 274, 638], [252, 276, 582], [252, 282, 627], [252, 366, 531], [252, 395, 582], [252, 396, 582], [252, 403, 627], [252, 426, 531], [252, 429, 582], [252, 436, 404], [252, 439, 617], [252, 453, 531], [252, 454, 531], [252, 455, 531], [252, 456, 531], [252, 457, 531], [252, 461, 459], [252, 463, 459], [252, 481, 627], [252, 487, 627], [252, 488, 638], [252, 489, 638], [252, 492, 582], [252, 494, 617], [252, 505, 531], [252, 507, 617], [252, 510, 638], [252, 511, 638], [252, 515, 531], [252, 516, 531], [252, 517, 531], [252, 527, 627], [252, 528, 627], [252, 537, 459], [252, 540, 582], [252, 542, 230], [252, 543, 230], [252, 546, 404], [252, 547, 638], [252, 558, 531], [252, 567, 638], [252, 575, 627], [252, 579, 638], [252, 582, 483], [252, 584, 582], [252, 588, 638], [252, 589, 638], [252, 591, 531], [252, 592, 582], [252, 597, 627], [252, 598, 627], [252, 601, 582], [252, 604, 627], [252, 608, 582], [252, 610, 459], [252, 616, 582], [252, 620, 638], [252, 623, 531], [252, 626, 404], [252, 628, 483], [252, 629, 627], [252, 631, 483], [252, 632, 531], [252, 633, 582], [252, 637, 638], [252, 642, 627], [253, 255, 627], [253, 257, 531], [253, 260, 582], [253, 263, 531], [253, 264, 551], [253, 273, 638], [253, 274, 638], [253, 276, 582], [253, 277, 633], [253, 282, 627], [253, 283, 643], [253, 296, 10], [253, 298, 10], [253, 325, 672], [253, 359, 470], [253, 366, 531], [253, 384, 483], [253, 387, 149], [253, 394, 643], [253, 395, 551], [253, 396, 582], [253, 403, 627], [253, 404, 483], [253, 406, 643], [253, 410, 643], [253, 411, 643], [253, 412, 643], [253, 414, 643], [253, 416, 643], [253, 417, 643], [253, 418, 643], [253, 420, 643], [253, 421, 643], [253, 422, 643], [253, 425, 458], [253, 426, 531], [253, 429, 582], [253, 433, 551], [253, 436, 431], [253, 448, 458], [253, 453, 531], [253, 454, 531], [253, 455, 531], [253, 456, 531], [253, 457, 531], [253, 459, 462], [253, 460, 462], [253, 461, 462], [253, 462, 458], [253, 463, 462], [253, 481, 627], [253, 487, 627], [253, 488, 638], [253, 489, 638], [253, 492, 582], [253, 496, 483], [253, 503, 449], [253, 505, 531], [253, 510, 638], [253, 511, 638], [253, 514, 643], [253, 515, 531], [253, 516, 531], [253, 517, 531], [253, 527, 627], [253, 528, 627], [253, 532, 551], [253, 537, 462], [253, 539, 470], [253, 540, 582], [253, 541, 483], [253, 544, 643], [253, 546, 626], [253, 547, 638], [253, 548, 470], [253, 556, 470], [253, 558, 531], [253, 561, 10], [253, 567, 638], [253, 575, 627], [253, 579, 638], [253, 580, 643], [253, 584, 582], [253, 585, 643], [253, 587, 483], [253, 588, 638], [253, 589, 638], [253, 591, 531], [253, 592, 582], [253, 597, 627], [253, 598, 627], [253, 601, 582], [253, 603, 10], [253, 604, 627], [253, 607, 483], [253, 608, 582], [253, 610, 462], [253, 616, 582], [253, 620, 638], [253, 623, 531], [253, 629, 627], [253, 632, 531], [253, 633, 582], [253, 637, 638], [253, 642, 627], [253, 683, 672], [254, 280, 641], [254, 282, 642], [254, 292, 450], [254, 296, 31], [254, 298, 31], [254, 504, 567], [254, 561, 31], [254, 603, 31], [255, 256, 64], [255, 260, 627], [255, 262, 64], [255, 264, 483], [255, 266, 627], [255, 267, 64], [255, 272, 529], [255, 273, 487], [255, 274, 487], [255, 275, 423], [255, 280, 627], [255, 283, 412], [255, 286, 423], [255, 290, 64], [255, 291, 529], [255, 293, 64], [255, 294, 64], [255, 297, 423], [255, 299, 627], [255, 352, 627], [255, 354, 64], [255, 355, 423], [255, 357, 529], [255, 362, 64], [255, 363, 627], [255, 394, 412], [255, 395, 627], [255, 396, 483], [255, 399, 64], [255, 405, 423], [255, 406, 412], [255, 409, 529], [255, 410, 412], [255, 411, 412], [255, 412, 423], [255, 413, 423], [255, 414, 412], [255, 416, 412], [255, 417, 529], [255, 418, 412], [255, 420, 412], [255, 421, 412], [255, 422, 412], [255, 428, 627], [255, 429, 627], [255, 430, 627], [255, 431, 627], [255, 432, 627], [255, 433, 627], [255, 434, 627], [255, 435, 627], [255, 436, 404], [255, 438, 423], [255, 439, 617], [255, 461, 459], [255, 463, 459], [255, 469, 64], [255, 473, 529], [255, 488, 487], [255, 489, 487], [255, 494, 627], [255, 503, 193], [255, 507, 617], [255, 510, 487], [255, 511, 487], [255, 512, 423], [255, 514, 423], [255, 519, 529], [255, 530, 627], [255, 537, 459], [255, 540, 483], [255, 542, 230], [255, 543, 230], [255, 544, 412], [255, 546, 404], [255, 547, 487], [255, 553, 64], [255, 555, 529], [255, 557, 423], [255, 559, 64], [255, 567, 487], [255, 574, 627], [255, 579, 487], [255, 580, 412], [255, 582, 627], [255, 585, 412], [255, 586, 64], [255, 588, 487], [255, 589, 487], [255, 592, 627], [255, 600, 627], [255, 601, 483], [255, 608, 483], [255, 610, 459], [255, 612, 627], [255, 616, 483], [255, 620, 487], [255, 621, 627], [255, 622, 627], [255, 625, 627], [255, 626, 627], [255, 628, 627], [255, 631, 627], [255, 633, 483], [255, 635, 627], [255, 637, 487], [255, 638, 627], [255, 641, 627], [255, 643, 423], [255, 644, 529], [255, 648, 423], [255, 649, 627], [256, 257, 456], [256, 263, 456], [256, 264, 41], [256, 272, 15], [256, 273, 511], [256, 274, 511], [256, 282, 64], [256, 283, 413], [256, 291, 15], [256, 296, 502], [256, 297, 413], [256, 298, 502], [256, 351, 96], [256, 353, 11], [256, 357, 15], [256, 359, 96], [256, 366, 456], [256, 394, 413], [256, 395, 41], [256, 405, 413], [256, 406, 413], [256, 409, 473], [256, 410, 413], [256, 411, 413], [256, 412, 413], [256, 414, 413], [256, 416, 413], [256, 417, 15], [256, 418, 413], [256, 420, 413], [256, 421, 413], [256, 422, 413], [256, 425, 11], [256, 436, 546], [256, 448, 11], [256, 455, 456], [256, 457, 456], [256, 470, 96], [256, 481, 64], [256, 488, 511], [256, 489, 511], [256, 505, 456], [256, 510, 511], [256, 512, 413], [256, 514, 413], [256, 515, 456], [256, 516, 456], [256, 519, 15], [256, 527, 64], [256, 539, 96], [256, 544, 413], [256, 545, 11], [256, 547, 511], [256, 548, 96], [256, 555, 15], [256, 556, 96], [256, 557, 413], [256, 558, 456], [256, 561, 502], [256, 567, 511], [256, 579, 511], [256, 580, 413], [256, 585, 413], [256, 588, 511], [256, 589, 511], [256, 591, 456], [256, 598, 64], [256, 603, 502], [256, 604, 64], [256, 620, 511], [256, 623, 456], [256, 629, 64], [256, 642, 64], [256, 643, 413], [256, 644, 15], [257, 260, 531], [257, 262, 456], [257, 266, 531], [257, 267, 456], [257, 280, 531], [257, 290, 456], [257, 293, 456], [257, 294, 456], [257, 296, 426], [257, 298, 426], [257, 299, 531], [257, 352, 531], [257, 353, 426], [257, 354, 456], [257, 357, 426], [257, 359, 457], [257, 362, 456], [257, 363, 531], [257, 395, 531], [257, 399, 456], [257, 409, 426], [257, 417, 244], [257, 424, 426], [257, 425, 426], [257, 428, 531], [257, 429, 531], [257, 430, 531], [257, 431, 531], [257, 432, 531], [257, 433, 531], [257, 434, 531], [257, 435, 531], [257, 448, 426], [257, 449, 518], [257, 469, 456], [257, 494, 531], [257, 503, 518], [257, 530, 531], [257, 532, 531], [257, 539, 457], [257, 545, 426], [257, 548, 457], [257, 551, 531], [257, 553, 456], [257, 555, 426], [257, 556, 457], [257, 559, 456], [257, 561, 426], [257, 574, 531], [257, 582, 531], [257, 586, 456], [257, 592, 531], [257, 593, 518], [257, 594, 531], [257, 600, 531], [257, 603, 426], [257, 612, 531], [257, 618, 531], [257, 621, 531], [257, 622, 531], [257, 625, 531], [257, 626, 531], [257, 627, 531], [257, 628, 531], [257, 631, 531], [257, 635, 531], [257, 638, 531], [257, 641, 531], [257, 644, 244], [257, 649, 531], [257, 712, 426], [258, 275, 639], [258, 292, 647], [258, 296, 448], [258, 298, 448], [258, 353, 448], [258, 357, 73], [258, 425, 73], [258, 448, 73], [258, 450, 647], [258, 459, 460], [258, 461, 460], [258, 463, 460], [258, 537, 460], [258, 545, 73], [258, 555, 73], [258, 561, 448], [258, 603, 448], [258, 610, 460], [259, 264, 551], [259, 283, 643], [259, 296, 10], [259, 298, 10], [259, 359, 470], [259, 387, 149], [259, 394, 643], [259, 395, 551], [259, 406, 643], [259, 410, 643], [259, 411, 643], [259, 412, 643], [259, 414, 643], [259, 416, 643], [259, 417, 643], [259, 418, 643], [259, 420, 643], [259, 421, 643], [259, 422, 643], [259, 425, 458], [259, 433, 551], [259, 448, 458], [259, 459, 462], [259, 460, 462], [259, 461, 462], [259, 462, 458], [259, 463, 462], [259, 503, 449], [259, 514, 643], [259, 532, 551], [259, 537, 462], [259, 539, 470], [259, 544, 643], [259, 548, 470], [259, 556, 470], [259, 558, 401], [259, 561, 10], [259, 580, 643], [259, 585, 643], [259, 591, 401], [259, 603, 10], [259, 610, 462], [260, 260, 582], [260, 263, 531], [260, 264, 2], [260, 266, 582], [260, 273, 638], [260, 274, 638], [260, 276, 582], [260, 277, 633], [260, 280, 582], [260, 282, 627], [260, 299, 495], [260, 352, 582], [260, 363, 582], [260, 366, 531], [260, 384, 483], [260, 395, 2], [260, 396, 582], [260, 403, 627], [260, 404, 483], [260, 426, 531], [260, 428, 582], [260, 429, 582], [260, 430, 582], [260, 431, 582], [260, 432, 582], [260, 433, 582], [260, 434, 582], [260, 435, 582], [260, 436, 431], [260, 453, 531], [260, 454, 531], [260, 455, 531], [260, 456, 531], [260, 457, 531], [260, 481, 627], [260, 487, 627], [260, 488, 638], [260, 489, 638], [260, 492, 582], [260, 494, 582], [260, 496, 483], [260, 505, 531], [260, 510, 638], [260, 511, 638], [260, 515, 531], [260, 516, 531], [260, 517, 531], [260, 527, 627], [260, 528, 627], [260, 530, 582], [260, 540, 582], [260, 541, 483], [260, 546, 626], [260, 547, 638], [260, 558, 531], [260, 567, 638], [260, 574, 582], [260, 575, 627], [260, 579, 638], [260, 584, 582], [260, 587, 483], [260, 588, 638], [260, 589, 638], [260, 591, 531], [260, 592, 582], [260, 597, 627], [260, 598, 627], [260, 600, 582], [260, 601, 582], [260, 604, 627], [260, 607, 483], [260, 608, 582], [260, 612, 582], [260, 616, 582], [260, 620, 638], [260, 621, 582], [260, 622, 582], [260, 623, 531], [260, 625, 582], [260, 626, 582], [260, 628, 582], [260, 629, 627], [260, 631, 582], [260, 632, 531], [260, 633, 582], [260, 635, 582], [260, 637, 638], [260, 641, 582], [260, 642, 627], [260, 649, 495], [261, 280, 641], [261, 282, 642], [261, 292, 450], [261, 300, 595], [261, 316, 318], [261, 468, 595], [261, 504, 567], [261, 538, 595], [261, 552, 595], [262, 263, 456], [262, 264, 41], [262, 272, 15], [262, 273, 511], [262, 274, 511], [262, 275, 639], [262, 282, 64], [262, 283, 413], [262, 291, 15], [262, 296, 138], [262, 297, 413], [262, 298, 138], [262, 351, 96], [262, 353, 11], [262, 357, 15], [262, 359, 30], [262, 366, 456], [262, 394, 413], [262, 395, 41], [262, 405, 413], [262, 406, 413], [262, 409, 473], [262, 410, 413], [262, 411, 413], [262, 412, 413], [262, 414, 413], [262, 416, 413], [262, 417, 133], [262, 418, 413], [262, 420, 413], [262, 421, 413], [262, 422, 413], [262, 425, 11], [262, 436, 546], [262, 448, 11], [262, 455, 456], [262, 457, 456], [262, 470, 96], [262, 481, 64], [262, 488, 511], [262, 489, 511], [262, 505, 456], [262, 510, 511], [262, 512, 413], [262, 514, 413], [262, 515, 456], [262, 516, 456], [262, 519, 15], [262, 527, 64], [262, 539, 30], [262, 544, 413], [262, 545, 11], [262, 547, 511], [262, 548, 30], [262, 555, 15], [262, 556, 30], [262, 557, 413], [262, 558, 456], [262, 561, 502], [262, 567, 511], [262, 579, 511], [262, 580, 413], [262, 585, 413], [262, 588, 511], [262, 589, 511], [262, 591, 456], [262, 598, 64], [262, 603, 294], [262, 604, 64], [262, 620, 511], [262, 623, 456], [262, 629, 64], [262, 642, 64], [262, 643, 413], [262, 644, 133], [263, 266, 531], [263, 267, 456], [263, 280, 531], [263, 290, 456], [263, 293, 456], [263, 294, 456], [263, 296, 426], [263, 298, 426], [263, 299, 531], [263, 352, 531], [263, 353, 426], [263, 354, 456], [263, 357, 426], [263, 359, 457], [263, 362, 456], [263, 363, 531], [263, 395, 531], [263, 399, 456], [263, 409, 426], [263, 417, 244], [263, 424, 426], [263, 425, 426], [263, 428, 531], [263, 429, 531], [263, 430, 531], [263, 431, 531], [263, 432, 531], [263, 433, 531], [263, 434, 531], [263, 435, 531], [263, 448, 426], [263, 449, 518], [263, 469, 456], [263, 494, 531], [263, 503, 518], [263, 530, 531], [263, 532, 531], [263, 539, 457], [263, 545, 426], [263, 548, 457], [263, 551, 531], [263, 553, 456], [263, 555, 426], [263, 556, 457], [263, 559, 456], [263, 561, 426], [263, 574, 531], [263, 582, 531], [263, 586, 456], [263, 592, 531], [263, 593, 518], [263, 594, 531], [263, 600, 531], [263, 603, 426], [263, 612, 531], [263, 618, 531], [263, 621, 531], [263, 622, 531], [263, 625, 531], [263, 626, 531], [263, 627, 531], [263, 628, 531], [263, 631, 531], [263, 635, 531], [263, 638, 531], [263, 641, 531], [263, 644, 244], [263, 649, 531], [263, 712, 426], [264, 264, 2], [264, 266, 41], [264, 267, 551], [264, 268, 551], [264, 269, 551], [264, 271, 551], [264, 277, 633], [264, 279, 551], [264, 280, 41], [264, 281, 551], [264, 282, 483], [264, 286, 551], [264, 288, 551], [264, 290, 41], [264, 293, 41], [264, 294, 41], [264, 299, 41], [264, 325, 672], [264, 352, 582], [264, 354, 41], [264, 362, 41], [264, 363, 582], [264, 379, 551], [264, 384, 483], [264, 387, 551], [264, 388, 551], [264, 395, 2], [264, 399, 41], [264, 403, 483], [264, 404, 483], [264, 428, 2], [264, 429, 582], [264, 430, 582], [264, 431, 582], [264, 432, 582], [264, 433, 582], [264, 434, 582], [264, 435, 582], [264, 469, 41], [264, 481, 483], [264, 486, 2], [264, 487, 483], [264, 492, 2], [264, 494, 582], [264, 496, 483], [264, 502, 41], [264, 527, 483], [264, 528, 483], [264, 530, 551], [264, 540, 633], [264, 541, 483], [264, 553, 41], [264, 554, 551], [264, 559, 41], [264, 563, 551], [264, 574, 551], [264, 575, 483], [264, 578, 551], [264, 586, 41], [264, 587, 483], [264, 592, 582], [264, 597, 483], [264, 598, 483], [264, 600, 551], [264, 601, 2], [264, 604, 483], [264, 607, 483], [264, 608, 633], [264, 612, 582], [264, 616, 633], [264, 618, 551], [264, 621, 551], [264, 622, 582], [264, 625, 582], [264, 626, 582], [264, 628, 551], [264, 629, 483], [264, 631, 582], [264, 635, 41], [264, 641, 41], [264, 642, 483], [264, 649, 551], [264, 683, 672], [265, 275, 639], [265, 292, 647], [265, 296, 448], [265, 298, 448], [265, 353, 448], [265, 357, 73], [265, 425, 73], [265, 448, 73], [265, 450, 647], [265, 459, 460], [265, 461, 460], [265, 463, 460], [265, 537, 460], [265, 545, 73], [265, 555, 73], [265, 561, 448], [265, 603, 448], [265, 610, 460], [266, 272, 15], [266, 273, 638], [266, 274, 638], [266, 276, 582], [266, 282, 627], [266, 283, 413], [266, 291, 15], [266, 296, 138], [266, 297, 413], [266, 298, 138], [266, 351, 96], [266, 353, 11], [266, 357, 15], [266, 359, 30], [266, 366, 531], [266, 394, 413], [266, 395, 41], [266, 396, 582], [266, 403, 627], [266, 405, 413], [266, 406, 413], [266, 409, 473], [266, 410, 413], [266, 411, 413], [266, 412, 413], [266, 414, 413], [266, 416, 413], [266, 417, 133], [266, 418, 413], [266, 420, 413], [266, 421, 413], [266, 422, 413], [266, 425, 11], [266, 426, 531], [266, 429, 582], [266, 436, 546], [266, 448, 11], [266, 453, 531], [266, 454, 531], [266, 455, 531], [266, 456, 531], [266, 457, 531], [266, 470, 96], [266, 481, 627], [266, 487, 627], [266, 488, 638], [266, 489, 638], [266, 492, 582], [266, 505, 531], [266, 510, 638], [266, 511, 638], [266, 512, 413], [266, 514, 413], [266, 515, 531], [266, 516, 531], [266, 517, 531], [266, 519, 15], [266, 527, 627], [266, 528, 627], [266, 539, 30], [266, 540, 582], [266, 544, 413], [266, 545, 11], [266, 546, 626], [266, 547, 638], [266, 548, 30], [266, 555, 15], [266, 556, 30], [266, 557, 413], [266, 558, 531], [266, 561, 502], [266, 567, 638], [266, 575, 627], [266, 579, 638], [266, 580, 413], [266, 584, 582], [266, 585, 413], [266, 588, 638], [266, 589, 638], [266, 591, 531], [266, 592, 582], [266, 597, 627], [266, 598, 627], [266, 601, 582], [266, 603, 294], [266, 604, 627], [266, 608, 582], [266, 616, 582], [266, 620, 638], [266, 623, 531], [266, 629, 627], [266, 632, 531], [266, 633, 582], [266, 637, 638], [266, 642, 627], [266, 643, 413], [266, 644, 133], [267, 272, 15], [267, 273, 511], [267, 274, 511], [267, 282, 64], [267, 283, 413], [267, 291, 15], [267, 296, 138], [267, 297, 413], [267, 298, 138], [267, 351, 96], [267, 353, 11], [267, 357, 15], [267, 359, 30], [267, 366, 456], [267, 394, 413], [267, 395, 551], [267, 405, 413], [267, 406, 413], [267, 409, 473], [267, 410, 413], [267, 411, 413], [267, 412, 413], [267, 414, 413], [267, 416, 413], [267, 417, 133], [267, 418, 413], [267, 420, 413], [267, 421, 413], [267, 422, 413], [267, 425, 11], [267, 433, 551], [267, 436, 546], [267, 448, 11], [267, 455, 456], [267, 457, 456], [267, 470, 96], [267, 481, 64], [267, 488, 511], [267, 489, 511], [267, 505, 456], [267, 510, 511], [267, 512, 413], [267, 514, 413], [267, 515, 456], [267, 516, 456], [267, 519, 15], [267, 527, 64], [267, 532, 551], [267, 539, 30], [267, 544, 413], [267, 545, 11], [267, 547, 511], [267, 548, 30], [267, 555, 15], [267, 556, 30], [267, 557, 413], [267, 558, 456], [267, 561, 502], [267, 567, 511], [267, 579, 511], [267, 580, 413], [267, 585, 413], [267, 588, 511], [267, 589, 511], [267, 591, 456], [267, 598, 64], [267, 603, 294], [267, 604, 64], [267, 620, 511], [267, 623, 456], [267, 629, 64], [267, 642, 64], [267, 643, 413], [267, 644, 133], [268, 283, 643], [268, 296, 10], [268, 298, 10], [268, 359, 470], [268, 387, 149], [268, 394, 643], [268, 395, 551], [268, 406, 643], [268, 410, 643], [268, 411, 643], [268, 412, 643], [268, 414, 643], [268, 416, 643], [268, 417, 643], [268, 418, 643], [268, 420, 643], [268, 421, 643], [268, 422, 643], [268, 425, 458], [268, 433, 551], [268, 448, 458], [268, 459, 462], [268, 460, 462], [268, 461, 462], [268, 462, 458], [268, 463, 462], [268, 503, 449], [268, 514, 643], [268, 532, 551], [268, 537, 462], [268, 539, 470], [268, 544, 643], [268, 548, 470], [268, 556, 470], [268, 558, 401], [268, 561, 10], [268, 580, 643], [268, 585, 643], [268, 591, 401], [268, 603, 10], [268, 610, 462], [269, 280, 641], [269, 282, 642], [269, 292, 450], [269, 296, 10], [269, 298, 10], [269, 395, 551], [269, 433, 551], [269, 504, 567], [269, 532, 551], [269, 561, 10], [269, 603, 10], [270, 275, 639], [270, 292, 647], [270, 296, 448], [270, 298, 448], [270, 353, 448], [270, 357, 73], [270, 425, 73], [270, 448, 73], [270, 450, 647], [270, 459, 460], [270, 461, 460], [270, 463, 460], [270, 537, 460], [270, 545, 73], [270, 555, 73], [270, 561, 448], [270, 603, 448], [270, 610, 460], [271, 280, 641], [271, 282, 642], [271, 292, 450], [271, 296, 10], [271, 298, 10], [271, 395, 551], [271, 433, 551], [271, 504, 567], [271, 532, 551], [271, 561, 10], [271, 603, 10], [272, 272, 467], [272, 280, 15], [272, 282, 529], [272, 290, 15], [272, 291, 467], [272, 293, 15], [272, 294, 15], [272, 299, 15], [272, 300, 467], [272, 325, 672], [272, 352, 15], [272, 354, 15], [272, 357, 467], [272, 362, 15], [272, 369, 15], [272, 376, 473], [272, 389, 473], [272, 390, 467], [272, 399, 15], [272, 403, 529], [272, 407, 467], [272, 409, 467], [272, 417, 467], [272, 434, 15], [272, 449, 520], [272, 464, 467], [272, 465, 467], [272, 466, 467], [272, 468, 467], [272, 469, 15], [272, 473, 467], [272, 481, 529], [272, 483, 529], [272, 486, 117], [272, 487, 529], [272, 491, 467], [272, 502, 15], [272, 503, 520], [272, 518, 520], [272, 519, 467], [272, 521, 467], [272, 522, 467], [272, 527, 529], [272, 528, 529], [272, 538, 467], [272, 552, 467], [272, 553, 15], [272, 554, 15], [272, 555, 467], [272, 559, 15], [272, 575, 529], [272, 577, 467], [272, 581, 467], [272, 586, 15], [272, 593, 520], [272, 595, 467], [272, 597, 529], [272, 598, 529], [272, 604, 529], [272, 621, 15], [272, 629, 529], [272, 635, 15], [272, 636, 467], [272, 641, 15], [272, 642, 529], [272, 644, 467], [272, 649, 15], [272, 683, 672], [272, 714, 467], [273, 280, 638], [273, 282, 487], [273, 285, 620], [273, 290, 511], [273, 293, 511], [273, 294, 511], [273, 296, 571], [273, 298, 571], [273, 299, 638], [273, 351, 99], [273, 352, 638], [273, 353, 571], [273, 354, 511], [273, 357, 571], [273, 359, 99], [273, 362, 511], [273, 363, 638], [273, 368, 99], [273, 381, 620], [273, 383, 571], [273, 386, 571], [273, 395, 638], [273, 399, 511], [273, 403, 487], [273, 409, 571], [273, 424, 571], [273, 425, 571], [273, 426, 571], [273, 428, 638], [273, 429, 638], [273, 430, 638], [273, 431, 638], [273, 432, 638], [273, 433, 638], [273, 434, 638], [273, 435, 638], [273, 443, 571], [273, 448, 571], [273, 469, 511], [273, 470, 99], [273, 475, 620], [273, 481, 487], [273, 494, 638], [273, 502, 511], [273, 527, 487], [273, 528, 487], [273, 530, 638], [273, 536, 620], [273, 539, 99], [273, 545, 99], [273, 548, 228], [273, 553, 511], [273, 555, 571], [273, 556, 228], [273, 559, 511], [273, 561, 571], [273, 569, 620], [273, 574, 638], [273, 586, 511], [273, 590, 620], [273, 592, 638], [273, 596, 99], [273, 597, 487], [273, 598, 487], [273, 600, 638], [273, 603, 571], [273, 604, 487], [273, 612, 638], [273, 621, 638], [273, 622, 638], [273, 625, 638], [273, 626, 638], [273, 628, 638], [273, 629, 487], [273, 631, 638], [273, 635, 638], [273, 641, 638], [273, 642, 487], [273, 644, 157], [273, 649, 638], [273, 712, 571], [274, 280, 638], [274, 282, 487], [274, 285, 620], [274, 290, 511], [274, 293, 511], [274, 294, 511], [274, 296, 571], [274, 298, 571], [274, 299, 638], [274, 351, 99], [274, 352, 638], [274, 353, 571], [274, 354, 511], [274, 357, 571], [274, 359, 99], [274, 362, 511], [274, 363, 638], [274, 368, 99], [274, 381, 620], [274, 383, 571], [274, 386, 571], [274, 395, 638], [274, 399, 511], [274, 403, 487], [274, 409, 571], [274, 424, 571], [274, 425, 571], [274, 426, 571], [274, 428, 638], [274, 429, 638], [274, 430, 638], [274, 431, 638], [274, 432, 638], [274, 433, 638], [274, 434, 638], [274, 435, 638], [274, 443, 571], [274, 448, 571], [274, 469, 511], [274, 470, 99], [274, 475, 620], [274, 481, 487], [274, 494, 638], [274, 502, 511], [274, 527, 487], [274, 528, 487], [274, 530, 638], [274, 536, 620], [274, 539, 99], [274, 545, 99], [274, 548, 228], [274, 553, 511], [274, 555, 571], [274, 556, 228], [274, 559, 511], [274, 561, 571], [274, 569, 620], [274, 574, 638], [274, 586, 511], [274, 590, 620], [274, 592, 638], [274, 596, 99], [274, 597, 487], [274, 598, 487], [274, 600, 638], [274, 603, 571], [274, 604, 487], [274, 612, 638], [274, 621, 638], [274, 622, 638], [274, 625, 638], [274, 626, 638], [274, 628, 638], [274, 629, 487], [274, 631, 638], [274, 635, 638], [274, 641, 638], [274, 642, 487], [274, 644, 157], [274, 649, 638], [274, 712, 571], [275, 282, 423], [275, 285, 639], [275, 289, 639], [275, 292, 639], [275, 296, 409], [275, 298, 409], [275, 353, 409], [275, 357, 409], [275, 361, 639], [275, 381, 639], [275, 393, 639], [275, 398, 639], [275, 400, 639], [275, 404, 639], [275, 425, 409], [275, 430, 639], [275, 431, 639], [275, 432, 639], [275, 435, 639], [275, 436, 438], [275, 438, 639], [275, 439, 639], [275, 440, 639], [275, 441, 639], [275, 444, 639], [275, 445, 639], [275, 446, 639], [275, 447, 639], [275, 448, 409], [275, 449, 639], [275, 450, 639], [275, 451, 639], [275, 452, 639], [275, 469, 639], [275, 474, 639], [275, 475, 639], [275, 481, 423], [275, 484, 639], [275, 494, 438], [275, 497, 639], [275, 503, 639], [275, 507, 639], [275, 518, 639], [275, 519, 639], [275, 524, 639], [275, 527, 423], [275, 528, 423], [275, 536, 639], [275, 542, 438], [275, 543, 438], [275, 545, 409], [275, 546, 438], [275, 549, 639], [275, 550, 639], [275, 555, 409], [275, 561, 409], [275, 566, 639], [275, 568, 508], [275, 569, 639], [275, 570, 508], [275, 573, 508], [275, 583, 639], [275, 590, 639], [275, 593, 639], [275, 597, 423], [275, 598, 423], [275, 599, 639], [275, 602, 639], [275, 603, 409], [275, 604, 423], [275, 605, 639], [275, 606, 639], [275, 615, 639], [275, 617, 639], [275, 624, 639], [275, 625, 639], [275, 626, 438], [275, 629, 423], [275, 630, 639], [275, 634, 639], [275, 642, 423], [275, 646, 639], [275, 647, 639], [275, 712, 409], [276, 280, 582], [276, 299, 582], [276, 352, 582], [276, 363, 582], [276, 395, 582], [276, 428, 582], [276, 429, 582], [276, 430, 582], [276, 431, 582], [276, 432, 582], [276, 433, 582], [276, 434, 582], [276, 435, 582], [276, 494, 582], [276, 530, 582], [276, 574, 582], [276, 592, 582], [276, 600, 582], [276, 612, 582], [276, 621, 582], [276, 622, 582], [276, 625, 582], [276, 626, 582], [276, 628, 582], [276, 631, 582], [276, 635, 582], [276, 641, 582], [276, 649, 582], [277, 280, 641], [277, 282, 642], [277, 292, 450], [277, 296, 31], [277, 298, 31], [277, 395, 633], [277, 504, 567], [277, 540, 633], [277, 561, 31], [277, 601, 633], [277, 603, 31], [277, 608, 633], [277, 616, 633], [277, 628, 633], [278, 362, 479], [278, 399, 479], [278, 469, 479], [278, 480, 533], [278, 586, 479], [278, 635, 479], [279, 280, 641], [279, 282, 642], [279, 292, 450], [279, 296, 10], [279, 298, 10], [279, 395, 551], [279, 433, 551], [279, 504, 567], [279, 532, 551], [279, 561, 10], [279, 603, 10], [280, 282, 627], [280, 283, 413], [280, 287, 641], [280, 288, 641], [280, 291, 15], [280, 295, 641], [280, 296, 138], [280, 297, 413], [280, 298, 138], [280, 351, 96], [280, 353, 11], [280, 354, 641], [280, 357, 15], [280, 359, 30], [280, 366, 531], [280, 384, 641], [280, 394, 413], [280, 395, 41], [280, 396, 582], [280, 402, 641], [280, 403, 627], [280, 405, 413], [280, 406, 413], [280, 409, 473], [280, 410, 413], [280, 411, 413], [280, 412, 413], [280, 414, 413], [280, 416, 413], [280, 417, 133], [280, 418, 413], [280, 420, 413], [280, 421, 413], [280, 422, 413], [280, 425, 11], [280, 426, 531], [280, 429, 582], [280, 436, 546], [280, 448, 11], [280, 453, 531], [280, 454, 531], [280, 455, 531], [280, 456, 531], [280, 457, 531], [280, 470, 96], [280, 481, 627], [280, 487, 627], [280, 488, 638], [280, 489, 638], [280, 490, 641], [280, 492, 582], [280, 504, 641], [280, 505, 531], [280, 510, 638], [280, 511, 638], [280, 512, 413], [280, 514, 413], [280, 515, 531], [280, 516, 531], [280, 517, 531], [280, 519, 15], [280, 527, 627], [280, 528, 627], [280, 534, 641], [280, 539, 30], [280, 540, 582], [280, 544, 413], [280, 545, 11], [280, 546, 626], [280, 547, 638], [280, 548, 30], [280, 555, 15], [280, 556, 30], [280, 557, 413], [280, 558, 531], [280, 560, 641], [280, 561, 502], [280, 563, 641], [280, 567, 638], [280, 575, 627], [280, 579, 638], [280, 580, 413], [280, 584, 582], [280, 585, 413], [280, 586, 641], [280, 588, 638], [280, 589, 638], [280, 591, 531], [280, 592, 582], [280, 597, 627], [280, 598, 627], [280, 600, 641], [280, 601, 582], [280, 603, 294], [280, 604, 627], [280, 608, 582], [280, 611, 641], [280, 616, 582], [280, 620, 638], [280, 623, 531], [280, 629, 627], [280, 632, 531], [280, 633, 582], [280, 637, 638], [280, 642, 627], [280, 643, 413], [280, 644, 133], [281, 395, 551], [281, 433, 551], [281, 532, 551], [282, 283, 412], [282, 286, 423], [282, 288, 642], [282, 290, 64], [282, 291, 529], [282, 293, 64], [282, 294, 64], [282, 295, 642], [282, 297, 423], [282, 298, 642], [282, 299, 627], [282, 352, 627], [282, 354, 64], [282, 355, 423], [282, 357, 529], [282, 359, 642], [282, 362, 64], [282, 363, 627], [282, 384, 642], [282, 394, 412], [282, 395, 627], [282, 396, 483], [282, 399, 64], [282, 402, 642], [282, 405, 423], [282, 406, 412], [282, 409, 529], [282, 410, 412], [282, 411, 412], [282, 412, 423], [282, 413, 423], [282, 414, 412], [282, 416, 412], [282, 417, 529], [282, 418, 412], [282, 420, 412], [282, 421, 412], [282, 422, 412], [282, 428, 627], [282, 429, 627], [282, 430, 627], [282, 431, 627], [282, 432, 627], [282, 433, 627], [282, 434, 627], [282, 435, 627], [282, 436, 404], [282, 438, 423], [282, 439, 617], [282, 461, 459], [282, 463, 459], [282, 469, 64], [282, 473, 529], [282, 488, 487], [282, 489, 487], [282, 490, 642], [282, 494, 627], [282, 503, 193], [282, 504, 642], [282, 507, 617], [282, 510, 487], [282, 511, 487], [282, 512, 423], [282, 514, 423], [282, 519, 529], [282, 530, 627], [282, 534, 642], [282, 537, 459], [282, 539, 642], [282, 540, 483], [282, 542, 230], [282, 543, 230], [282, 544, 412], [282, 546, 404], [282, 547, 487], [282, 548, 642], [282, 553, 64], [282, 555, 529], [282, 556, 642], [282, 557, 423], [282, 558, 642], [282, 559, 64], [282, 560, 642], [282, 563, 642], [282, 567, 487], [282, 574, 627], [282, 579, 487], [282, 580, 412], [282, 582, 627], [282, 585, 412], [282, 586, 64], [282, 588, 487], [282, 589, 487], [282, 592, 627], [282, 600, 627], [282, 601, 483], [282, 604, 642], [282, 608, 483], [282, 610, 459], [282, 611, 642], [282, 612, 627], [282, 616, 483], [282, 620, 487], [282, 621, 627], [282, 622, 627], [282, 625, 627], [282, 626, 627], [282, 628, 627], [282, 631, 627], [282, 633, 483], [282, 635, 627], [282, 637, 487], [282, 638, 627], [282, 641, 627], [282, 643, 423], [282, 644, 529], [282, 648, 423], [282, 649, 627], [283, 290, 413], [283, 293, 413], [283, 294, 413], [283, 296, 409], [283, 298, 409], [283, 299, 413], [283, 352, 413], [283, 353, 409], [283, 354, 413], [283, 357, 409], [283, 362, 413], [283, 387, 643], [283, 399, 413], [283, 425, 409], [283, 436, 542], [283, 448, 409], [283, 469, 413], [283, 481, 412], [283, 494, 438], [283, 502, 413], [283, 527, 412], [283, 528, 423], [283, 530, 643], [283, 542, 438], [283, 543, 542], [283, 545, 409], [283, 546, 542], [283, 553, 413], [283, 555, 409], [283, 559, 413], [283, 561, 409], [283, 568, 508], [283, 570, 508], [283, 573, 508], [283, 574, 643], [283, 586, 413], [283, 597, 423], [283, 598, 412], [283, 603, 409], [283, 604, 412], [283, 626, 542], [283, 628, 643], [283, 629, 412], [283, 635, 413], [283, 641, 413], [283, 642, 412], [283, 649, 413], [283, 712, 409], [284, 359, 470], [284, 387, 149], [284, 425, 458], [284, 448, 458], [284, 459, 462], [284, 460, 462], [284, 461, 462], [284, 462, 458], [284, 463, 462], [284, 503, 449], [284, 537, 462], [284, 539, 470], [284, 548, 470], [284, 556, 470], [284, 610, 462], [285, 463, 610], [285, 488, 620], [285, 510, 620], [285, 537, 610], [285, 547, 620], [285, 579, 620], [285, 588, 620], [285, 589, 620], [286, 296, 409], [286, 298, 409], [286, 353, 409], [286, 357, 409], [286, 395, 551], [286, 425, 409], [286, 433, 551], [286, 436, 438], [286, 448, 409], [286, 481, 423], [286, 494, 438], [286, 527, 423], [286, 528, 423], [286, 532, 551], [286, 542, 438], [286, 543, 438], [286, 545, 409], [286, 546, 438], [286, 555, 409], [286, 561, 409], [286, 568, 508], [286, 570, 508], [286, 573, 508], [286, 597, 423], [286, 598, 423], [286, 603, 409], [286, 604, 423], [286, 626, 438], [286, 629, 423], [286, 642, 423], [286, 712, 409], [287, 296, 31], [287, 298, 31], [287, 561, 31], [287, 603, 31], [288, 292, 450], [288, 296, 10], [288, 298, 10], [288, 395, 551], [288, 433, 551], [288, 504, 567], [288, 532, 551], [288, 561, 10], [288, 603, 10], [289, 292, 647], [289, 296, 448], [289, 298, 448], [289, 353, 448], [289, 357, 73], [289, 425, 73], [289, 448, 73], [289, 450, 647], [289, 459, 460], [289, 461, 460], [289, 463, 460], [289, 537, 460], [289, 545, 73], [289, 555, 73], [289, 561, 448], [289, 603, 448], [289, 610, 460], [290, 291, 15], [290, 296, 294], [290, 297, 413], [290, 298, 294], [290, 299, 495], [290, 351, 96], [290, 353, 11], [290, 357, 15], [290, 359, 30], [290, 366, 456], [290, 394, 413], [290, 395, 41], [290, 405, 413], [290, 406, 413], [290, 409, 473], [290, 410, 413], [290, 411, 413], [290, 412, 413], [290, 414, 413], [290, 416, 413], [290, 417, 15], [290, 418, 413], [290, 420, 413], [290, 421, 413], [290, 422, 413], [290, 425, 11], [290, 436, 546], [290, 448, 11], [290, 455, 456], [290, 457, 456], [290, 470, 96], [290, 481, 64], [290, 488, 511], [290, 489, 511], [290, 505, 456], [290, 510, 511], [290, 512, 413], [290, 514, 413], [290, 515, 456], [290, 516, 456], [290, 519, 15], [290, 527, 64], [290, 539, 30], [290, 544, 413], [290, 545, 11], [290, 547, 511], [290, 548, 30], [290, 555, 15], [290, 556, 30], [290, 557, 413], [290, 558, 456], [290, 561, 502], [290, 567, 511], [290, 579, 511], [290, 580, 413], [290, 585, 413], [290, 588, 511], [290, 589, 511], [290, 591, 456], [290, 598, 64], [290, 603, 294], [290, 604, 64], [290, 620, 511], [290, 623, 456], [290, 629, 64], [290, 642, 64], [290, 643, 413], [290, 644, 15], [290, 649, 495], [291, 293, 15], [291, 294, 15], [291, 299, 15], [291, 300, 467], [291, 352, 15], [291, 354, 15], [291, 362, 15], [291, 369, 15], [291, 376, 473], [291, 389, 473], [291, 399, 15], [291, 403, 529], [291, 434, 15], [291, 449, 593], [291, 464, 467], [291, 465, 467], [291, 466, 467], [291, 468, 467], [291, 469, 15], [291, 481, 529], [291, 483, 529], [291, 487, 529], [291, 491, 467], [291, 502, 15], [291, 503, 593], [291, 521, 467], [291, 522, 467], [291, 527, 529], [291, 528, 529], [291, 538, 467], [291, 552, 467], [291, 553, 15], [291, 554, 15], [291, 559, 15], [291, 575, 529], [291, 577, 467], [291, 581, 467], [291, 586, 15], [291, 595, 467], [291, 597, 529], [291, 598, 529], [291, 604, 529], [291, 621, 15], [291, 629, 529], [291, 635, 15], [291, 636, 467], [291, 641, 15], [291, 642, 529], [291, 649, 15], [292, 292, 647], [292, 295, 450], [292, 296, 448], [292, 298, 448], [292, 353, 448], [292, 357, 73], [292, 361, 647], [292, 393, 647], [292, 398, 647], [292, 402, 450], [292, 425, 73], [292, 430, 647], [292, 431, 647], [292, 432, 647], [292, 435, 647], [292, 444, 647], [292, 445, 647], [292, 446, 647], [292, 448, 73], [292, 449, 647], [292, 450, 647], [292, 451, 647], [292, 452, 647], [292, 459, 460], [292, 461, 460], [292, 463, 460], [292, 474, 647], [292, 484, 647], [292, 490, 450], [292, 497, 647], [292, 503, 647], [292, 504, 450], [292, 518, 647], [292, 524, 647], [292, 537, 460], [292, 545, 73], [292, 549, 647], [292, 550, 647], [292, 555, 73], [292, 560, 450], [292, 561, 448], [292, 563, 450], [292, 583, 647], [292, 593, 647], [292, 600, 450], [292, 602, 647], [292, 603, 448], [292, 605, 647], [292, 606, 647], [292, 610, 460], [292, 611, 450], [292, 615, 647], [292, 634, 647], [292, 646, 647], [293, 296, 294], [293, 297, 413], [293, 298, 294], [293, 299, 495], [293, 351, 96], [293, 353, 11], [293, 357, 15], [293, 359, 30], [293, 366, 456], [293, 394, 413], [293, 395, 41], [293, 405, 413], [293, 406, 413], [293, 409, 473], [293, 410, 413], [293, 411, 413], [293, 412, 413], [293, 414, 413], [293, 416, 413], [293, 417, 15], [293, 418, 413], [293, 420, 413], [293, 421, 413], [293, 422, 413], [293, 425, 11], [293, 436, 546], [293, 448, 11], [293, 455, 456], [293, 457, 456], [293, 470, 96], [293, 481, 64], [293, 488, 511], [293, 489, 511], [293, 505, 456], [293, 510, 511], [293, 512, 413], [293, 514, 413], [293, 515, 456], [293, 516, 456], [293, 519, 15], [293, 527, 64], [293, 539, 30], [293, 544, 413], [293, 545, 11], [293, 547, 511], [293, 548, 30], [293, 555, 15], [293, 556, 30], [293, 557, 413], [293, 558, 456], [293, 561, 502], [293, 567, 511], [293, 579, 511], [293, 580, 413], [293, 585, 413], [293, 588, 511], [293, 589, 511], [293, 591, 456], [293, 598, 64], [293, 603, 294], [293, 604, 64], [293, 620, 511], [293, 623, 456], [293, 629, 64], [293, 642, 64], [293, 643, 413], [293, 644, 15], [293, 649, 495], [294, 296, 502], [294, 297, 413], [294, 298, 502], [294, 351, 96], [294, 353, 11], [294, 357, 15], [294, 359, 96], [294, 366, 456], [294, 394, 413], [294, 395, 41], [294, 405, 413], [294, 406, 413], [294, 409, 473], [294, 410, 413], [294, 411, 413], [294, 412, 413], [294, 414, 413], [294, 416, 413], [294, 417, 15], [294, 418, 413], [294, 420, 413], [294, 421, 413], [294, 422, 413], [294, 425, 11], [294, 436, 546], [294, 448, 11], [294, 455, 456], [294, 457, 456], [294, 470, 96], [294, 481, 64], [294, 488, 511], [294, 489, 511], [294, 505, 456], [294, 510, 511], [294, 512, 413], [294, 514, 413], [294, 515, 456], [294, 516, 456], [294, 519, 15], [294, 527, 64], [294, 539, 96], [294, 544, 413], [294, 545, 11], [294, 547, 511], [294, 548, 96], [294, 555, 15], [294, 556, 96], [294, 557, 413], [294, 558, 456], [294, 561, 502], [294, 567, 511], [294, 579, 511], [294, 580, 413], [294, 585, 413], [294, 588, 511], [294, 589, 511], [294, 591, 456], [294, 598, 64], [294, 603, 502], [294, 604, 64], [294, 620, 511], [294, 623, 456], [294, 629, 64], [294, 642, 64], [294, 643, 413], [294, 644, 15], [295, 504, 567], [296, 297, 409], [296, 298, 31], [296, 299, 502], [296, 351, 97], [296, 352, 11], [296, 354, 502], [296, 355, 409], [296, 359, 97], [296, 361, 448], [296, 362, 138], [296, 366, 426], [296, 368, 545], [296, 369, 11], [296, 371, 613], [296, 384, 31], [296, 387, 10], [296, 388, 409], [296, 393, 448], [296, 394, 409], [296, 398, 448], [296, 399, 138], [296, 402, 31], [296, 405, 409], [296, 406, 409], [296, 408, 409], [296, 410, 409], [296, 411, 409], [296, 412, 409], [296, 413, 409], [296, 414, 409], [296, 416, 409], [296, 417, 409], [296, 418, 409], [296, 419, 409], [296, 420, 409], [296, 421, 409], [296, 422, 409], [296, 423, 409], [296, 425, 613], [296, 430, 448], [296, 431, 448], [296, 432, 448], [296, 435, 448], [296, 438, 409], [296, 441, 409], [296, 444, 448], [296, 445, 448], [296, 446, 448], [296, 449, 448], [296, 450, 448], [296, 451, 448], [296, 452, 448], [296, 454, 426], [296, 455, 426], [296, 456, 426], [296, 457, 426], [296, 458, 613], [296, 459, 425], [296, 460, 425], [296, 461, 425], [296, 462, 425], [296, 463, 425], [296, 469, 138], [296, 470, 97], [296, 474, 448], [296, 484, 448], [296, 488, 571], [296, 489, 571], [296, 490, 31], [296, 497, 448], [296, 502, 11], [296, 503, 448], [296, 505, 426], [296, 508, 409], [296, 510, 571], [296, 511, 571], [296, 512, 409], [296, 513, 409], [296, 514, 409], [296, 515, 426], [296, 516, 426], [296, 517, 426], [296, 518, 448], [296, 519, 73], [296, 520, 443], [296, 524, 448], [296, 530, 10], [296, 534, 31], [296, 537, 425], [296, 539, 97], [296, 544, 409], [296, 545, 39], [296, 547, 571], [296, 548, 97], [296, 549, 448], [296, 550, 448], [296, 553, 502], [296, 554, 11], [296, 556, 97], [296, 557, 409], [296, 558, 426], [296, 559, 502], [296, 561, 31], [296, 563, 10], [296, 567, 571], [296, 574, 10], [296, 578, 10], [296, 579, 571], [296, 580, 409], [296, 583, 448], [296, 585, 409], [296, 586, 138], [296, 588, 571], [296, 589, 571], [296, 591, 426], [296, 593, 448], [296, 594, 571], [296, 596, 545], [296, 599, 448], [296, 600, 10], [296, 602, 448], [296, 604, 31], [296, 605, 448], [296, 606, 448], [296, 610, 425], [296, 611, 31], [296, 615, 448], [296, 620, 571], [296, 621, 11], [296, 623, 426], [296, 624, 73], [296, 625, 73], [296, 628, 10], [296, 632, 426], [296, 634, 448], [296, 635, 138], [296, 637, 571], [296, 638, 571], [296, 641, 11], [296, 643, 409], [296, 646, 448], [296, 647, 448], [296, 648, 409], [296, 649, 11], [296, 719, 39], [297, 298, 409], [297, 299, 413], [297, 352, 413], [297, 353, 409], [297, 354, 413], [297, 357, 409], [297, 362, 413], [297, 399, 413], [297, 425, 409], [297, 436, 438], [297, 448, 409], [297, 469, 413], [297, 481, 423], [297, 494, 438], [297, 502, 413], [297, 527, 423], [297, 528, 423], [297, 542, 438], [297, 543, 438], [297, 545, 409], [297, 546, 438], [297, 553, 413], [297, 555, 409], [297, 559, 413], [297, 561, 409], [297, 568, 508], [297, 570, 508], [297, 573, 508], [297, 586, 413], [297, 597, 423], [297, 598, 423], [297, 603, 409], [297, 604, 423], [297, 626, 438], [297, 629, 423], [297, 635, 413], [297, 641, 413], [297, 642, 423], [297, 649, 413], [297, 712, 409], [298, 298, 31], [298, 299, 502], [298, 318, 357], [298, 351, 97], [298, 352, 11], [298, 354, 502], [298, 355, 409], [298, 359, 97], [298, 361, 448], [298, 362, 138], [298, 366, 426], [298, 368, 545], [298, 369, 11], [298, 371, 613], [298, 384, 31], [298, 387, 10], [298, 388, 409], [298, 393, 448], [298, 394, 409], [298, 398, 448], [298, 399, 138], [298, 402, 31], [298, 405, 409], [298, 406, 409], [298, 408, 409], [298, 410, 409], [298, 411, 409], [298, 412, 409], [298, 413, 409], [298, 414, 409], [298, 416, 409], [298, 417, 409], [298, 418, 409], [298, 419, 409], [298, 420, 409], [298, 421, 409], [298, 422, 409], [298, 423, 409], [298, 425, 613], [298, 430, 448], [298, 431, 448], [298, 432, 448], [298, 435, 448], [298, 438, 409], [298, 441, 409], [298, 444, 448], [298, 445, 448], [298, 446, 448], [298, 449, 448], [298, 450, 448], [298, 451, 448], [298, 452, 448], [298, 454, 426], [298, 455, 426], [298, 456, 426], [298, 457, 426], [298, 458, 613], [298, 459, 425], [298, 460, 425], [298, 461, 425], [298, 462, 425], [298, 463, 425], [298, 469, 138], [298, 470, 97], [298, 474, 448], [298, 484, 448], [298, 488, 571], [298, 489, 571], [298, 490, 31], [298, 497, 448], [298, 502, 11], [298, 503, 448], [298, 505, 426], [298, 508, 409], [298, 510, 571], [298, 511, 571], [298, 512, 409], [298, 513, 409], [298, 514, 409], [298, 515, 426], [298, 516, 426], [298, 517, 426], [298, 518, 448], [298, 519, 73], [298, 520, 443], [298, 524, 448], [298, 530, 10], [298, 534, 31], [298, 537, 425], [298, 539, 97], [298, 544, 409], [298, 545, 39], [298, 547, 571], [298, 548, 97], [298, 549, 448], [298, 550, 448], [298, 553, 502], [298, 554, 11], [298, 556, 97], [298, 557, 409], [298, 558, 426], [298, 559, 502], [298, 561, 31], [298, 563, 10], [298, 567, 571], [298, 574, 10], [298, 578, 10], [298, 579, 571], [298, 580, 409], [298, 583, 448], [298, 585, 409], [298, 586, 138], [298, 588, 571], [298, 589, 571], [298, 591, 426], [298, 593, 448], [298, 594, 571], [298, 596, 545], [298, 599, 448], [298, 600, 10], [298, 602, 448], [298, 603, 31], [298, 604, 31], [298, 605, 448], [298, 606, 448], [298, 610, 425], [298, 611, 31], [298, 615, 448], [298, 620, 571], [298, 621, 11], [298, 623, 426], [298, 624, 73], [298, 625, 73], [298, 628, 10], [298, 632, 426], [298, 634, 448], [298, 635, 138], [298, 637, 571], [298, 638, 571], [298, 641, 11], [298, 643, 409], [298, 646, 448], [298, 647, 448], [298, 648, 409], [298, 649, 11], [298, 719, 39], [299, 299, 495], [299, 351, 96], [299, 353, 11], [299, 357, 15], [299, 359, 96], [299, 366, 531], [299, 394, 413], [299, 395, 41], [299, 396, 582], [299, 403, 627], [299, 405, 413], [299, 406, 413], [299, 409, 473], [299, 410, 413], [299, 411, 413], [299, 412, 413], [299, 414, 413], [299, 416, 413], [299, 417, 15], [299, 418, 413], [299, 420, 413], [299, 421, 413], [299, 422, 413], [299, 425, 11], [299, 426, 531], [299, 428, 495], [299, 429, 495], [299, 433, 495], [299, 436, 546], [299, 448, 11], [299, 453, 531], [299, 454, 531], [299, 455, 531], [299, 456, 531], [299, 457, 531], [299, 470, 96], [299, 481, 627], [299, 486, 495], [299, 487, 627], [299, 488, 638], [299, 489, 638], [299, 492, 495], [299, 493, 495], [299, 505, 531], [299, 510, 638], [299, 511, 638], [299, 512, 413], [299, 513, 495], [299, 514, 413], [299, 515, 531], [299, 516, 531], [299, 517, 531], [299, 519, 15], [299, 527, 627], [299, 528, 627], [299, 539, 96], [299, 540, 495], [299, 544, 413], [299, 545, 11], [299, 546, 626], [299, 547, 638], [299, 548, 96], [299, 555, 15], [299, 556, 96], [299, 557, 413], [299, 558, 531], [299, 561, 502], [299, 567, 638], [299, 575, 627], [299, 579, 638], [299, 580, 413], [299, 584, 495], [299, 585, 413], [299, 588, 638], [299, 589, 638], [299, 591, 531], [299, 592, 495], [299, 597, 627], [299, 598, 627], [299, 601, 495], [299, 603, 502], [299, 604, 627], [299, 608, 495], [299, 612, 495], [299, 616, 495], [299, 620, 638], [299, 622, 495], [299, 623, 531], [299, 629, 627], [299, 632, 531], [299, 633, 495], [299, 637, 638], [299, 642, 627], [299, 643, 413], [299, 644, 15], [299, 649, 495], [300, 357, 467], [300, 390, 467], [300, 407, 467], [300, 409, 467], [300, 417, 272], [300, 449, 520], [300, 473, 467], [300, 486, 117], [300, 503, 520], [300, 518, 520], [300, 519, 467], [300, 555, 467], [300, 593, 520], [300, 644, 272], [300, 714, 467], [301, 302, 651], [301, 318, 697], [301, 343, 654], [303, 315, 691], [303, 318, 674], [303, 321, 671], [303, 325, 311], [303, 350, 670], [303, 685, 336], [307, 312, 656], [307, 321, 693], [308, 308, 682], [308, 318, 673], [308, 657, 683], [309, 690, 692], [310, 657, 330], [310, 658, 661], [311, 335, 684], [312, 325, 659], [313, 318, 680], [314, 318, 680], [315, 318, 666], [315, 338, 329], [315, 657, 675], [316, 334, 660], [316, 365, 318], [316, 658, 337], [317, 321, 698], [317, 376, 434], [317, 659, 676], [318, 319, 678], [318, 337, 324], [319, 334, 664], [321, 321, 694], [322, 325, 305], [323, 338, 677], [325, 327, 672], [325, 331, 699], [325, 334, 700], [325, 340, 662], [325, 344, 306], [325, 361, 672], [325, 424, 672], [325, 464, 672], [325, 465, 672], [325, 466, 672], [325, 467, 672], [325, 468, 672], [325, 491, 672], [325, 522, 672], [325, 540, 672], [325, 541, 672], [325, 581, 672], [325, 582, 672], [325, 601, 672], [325, 608, 672], [325, 616, 672], [325, 631, 672], [325, 633, 672], [325, 636, 672], [325, 659, 672], [326, 689, 314], [327, 331, 663], [327, 340, 662], [327, 663, 687], [327, 685, 660], [328, 330, 696], [328, 334, 692], [329, 347, 686], [330, 346, 331], [330, 661, 310], [334, 336, 664], [334, 347, 664], [334, 663, 328], [335, 335, 303], [336, 660, 685], [338, 338, 688], [338, 343, 326], [338, 434, 376], [339, 339, 340], [340, 340, 341], [341, 341, 342], [342, 342, 657], [343, 343, 344], [344, 344, 345], [345, 345, 346], [345, 398, 308], [345, 432, 73], [346, 346, 347], [349, 349, 669], [349, 655, 690], [350, 486, 323], [350, 669, 348], [351, 352, 96], [351, 353, 97], [351, 354, 96], [351, 357, 545], [351, 362, 96], [351, 399, 96], [351, 409, 39], [351, 424, 39], [351, 425, 545], [351, 448, 545], [351, 469, 96], [351, 488, 99], [351, 489, 99], [351, 502, 96], [351, 510, 99], [351, 511, 99], [351, 545, 39], [351, 547, 99], [351, 553, 96], [351, 555, 39], [351, 559, 96], [351, 561, 97], [351, 567, 99], [351, 579, 99], [351, 586, 96], [351, 588, 99], [351, 589, 99], [351, 603, 97], [351, 620, 99], [351, 635, 96], [351, 637, 99], [351, 641, 96], [351, 649, 96], [351, 712, 39], [352, 353, 11], [352, 357, 15], [352, 359, 96], [352, 366, 531], [352, 394, 413], [352, 395, 582], [352, 396, 582], [352, 403, 627], [352, 405, 413], [352, 406, 413], [352, 409, 473], [352, 410, 413], [352, 411, 413], [352, 412, 413], [352, 414, 413], [352, 416, 413], [352, 417, 15], [352, 418, 413], [352, 420, 413], [352, 421, 413], [352, 422, 413], [352, 425, 11], [352, 426, 531], [352, 429, 582], [352, 448, 11], [352, 453, 531], [352, 454, 531], [352, 455, 531], [352, 456, 531], [352, 457, 531], [352, 470, 96], [352, 481, 627], [352, 487, 627], [352, 488, 638], [352, 489, 638], [352, 492, 582], [352, 505, 531], [352, 510, 638], [352, 511, 638], [352, 512, 413], [352, 514, 413], [352, 515, 531], [352, 516, 531], [352, 517, 531], [352, 519, 15], [352, 527, 627], [352, 528, 627], [352, 539, 96], [352, 540, 582], [352, 544, 413], [352, 545, 11], [352, 547, 638], [352, 548, 96], [352, 555, 15], [352, 556, 96], [352, 557, 413], [352, 558, 531], [352, 561, 11], [352, 567, 638], [352, 575, 627], [352, 579, 638], [352, 580, 413], [352, 584, 582], [352, 585, 413], [352, 588, 638], [352, 589, 638], [352, 591, 531], [352, 592, 582], [352, 597, 627], [352, 598, 627], [352, 601, 582], [352, 603, 11], [352, 604, 627], [352, 608, 582], [352, 616, 582], [352, 620, 638], [352, 623, 531], [352, 629, 627], [352, 632, 531], [352, 633, 582], [352, 637, 638], [352, 642, 627], [352, 643, 413], [352, 644, 15], [353, 354, 11], [353, 355, 409], [353, 359, 97], [353, 361, 448], [353, 362, 11], [353, 366, 426], [353, 368, 545], [353, 369, 11], [353, 371, 613], [353, 388, 409], [353, 393, 448], [353, 394, 409], [353, 398, 448], [353, 399, 11], [353, 405, 409], [353, 406, 409], [353, 408, 409], [353, 410, 409], [353, 411, 409], [353, 412, 409], [353, 413, 409], [353, 414, 409], [353, 416, 409], [353, 417, 409], [353, 418, 409], [353, 419, 409], [353, 420, 409], [353, 421, 409], [353, 422, 409], [353, 423, 409], [353, 425, 613], [353, 430, 448], [353, 431, 448], [353, 432, 448], [353, 435, 448], [353, 438, 409], [353, 441, 409], [353, 444, 448], [353, 445, 448], [353, 446, 448], [353, 449, 448], [353, 450, 448], [353, 451, 448], [353, 452, 448], [353, 454, 426], [353, 455, 426], [353, 456, 426], [353, 457, 426], [353, 458, 613], [353, 459, 425], [353, 460, 425], [353, 461, 425], [353, 462, 425], [353, 463, 425], [353, 469, 11], [353, 470, 97], [353, 474, 448], [353, 484, 448], [353, 488, 571], [353, 489, 571], [353, 497, 448], [353, 502, 11], [353, 503, 448], [353, 505, 426], [353, 508, 409], [353, 510, 571], [353, 511, 571], [353, 512, 409], [353, 513, 409], [353, 514, 409], [353, 515, 426], [353, 516, 426], [353, 517, 426], [353, 518, 448], [353, 519, 73], [353, 520, 443], [353, 524, 448], [353, 537, 425], [353, 539, 97], [353, 544, 409], [353, 545, 39], [353, 547, 571], [353, 548, 97], [353, 549, 448], [353, 550, 448], [353, 553, 11], [353, 554, 11], [353, 556, 97], [353, 557, 409], [353, 558, 426], [353, 559, 11], [353, 567, 571], [353, 579, 571], [353, 580, 409], [353, 583, 448], [353, 585, 409], [353, 586, 11], [353, 588, 571], [353, 589, 571], [353, 591, 426], [353, 593, 448], [353, 594, 571], [353, 596, 545], [353, 599, 448], [353, 602, 448], [353, 605, 448], [353, 606, 448], [353, 610, 425], [353, 615, 448], [353, 620, 571], [353, 621, 11], [353, 623, 426], [353, 624, 73], [353, 625, 73], [353, 632, 426], [353, 634, 448], [353, 635, 11], [353, 637, 571], [353, 638, 571], [353, 641, 11], [353, 643, 409], [353, 646, 448], [353, 647, 448], [353, 648, 409], [353, 649, 11], [353, 719, 39], [354, 357, 15], [354, 359, 96], [354, 366, 456], [354, 394, 413], [354, 395, 41], [354, 405, 413], [354, 406, 413], [354, 409, 473], [354, 410, 413], [354, 411, 413], [354, 412, 413], [354, 414, 413], [354, 416, 413], [354, 417, 15], [354, 418, 413], [354, 420, 413], [354, 421, 413], [354, 422, 413], [354, 425, 11], [354, 436, 546], [354, 448, 11], [354, 455, 456], [354, 457, 456], [354, 470, 96], [354, 481, 64], [354, 488, 511], [354, 489, 511], [354, 505, 456], [354, 510, 511], [354, 512, 413], [354, 514, 413], [354, 515, 456], [354, 516, 456], [354, 519, 15], [354, 527, 64], [354, 539, 96], [354, 544, 413], [354, 545, 11], [354, 547, 511], [354, 548, 96], [354, 555, 15], [354, 556, 96], [354, 557, 413], [354, 558, 456], [354, 561, 502], [354, 567, 511], [354, 579, 511], [354, 580, 413], [354, 585, 413], [354, 588, 511], [354, 589, 511], [354, 591, 456], [354, 598, 64], [354, 603, 502], [354, 604, 64], [354, 620, 511], [354, 623, 456], [354, 629, 64], [354, 642, 64], [354, 643, 413], [354, 644, 15], [355, 357, 409], [355, 425, 409], [355, 436, 438], [355, 448, 409], [355, 481, 423], [355, 494, 438], [355, 527, 423], [355, 528, 423], [355, 542, 438], [355, 543, 438], [355, 545, 409], [355, 546, 438], [355, 555, 409], [355, 561, 409], [355, 568, 508], [355, 570, 508], [355, 573, 508], [355, 597, 423], [355, 598, 423], [355, 603, 409], [355, 604, 423], [355, 626, 438], [355, 629, 423], [355, 642, 423], [355, 712, 409], [357, 359, 545], [357, 361, 73], [357, 362, 15], [357, 366, 426], [357, 368, 545], [357, 369, 15], [357, 371, 613], [357, 376, 473], [357, 388, 409], [357, 389, 473], [357, 393, 73], [357, 394, 409], [357, 398, 73], [357, 399, 15], [357, 403, 529], [357, 405, 409], [357, 406, 409], [357, 408, 409], [357, 410, 409], [357, 411, 409], [357, 412, 409], [357, 413, 409], [357, 414, 409], [357, 416, 409], [357, 417, 409], [357, 418, 409], [357, 419, 409], [357, 420, 409], [357, 421, 409], [357, 422, 409], [357, 423, 409], [357, 425, 613], [357, 430, 73], [357, 431, 73], [357, 432, 73], [357, 434, 15], [357, 435, 73], [357, 438, 409], [357, 441, 409], [357, 444, 73], [357, 445, 73], [357, 446, 73], [357, 449, 73], [357, 450, 73], [357, 451, 73], [357, 452, 73], [357, 454, 426], [357, 455, 426], [357, 456, 426], [357, 457, 426], [357, 458, 613], [357, 459, 613], [357, 460, 613], [357, 461, 613], [357, 462, 613], [357, 463, 613], [357, 464, 467], [357, 465, 467], [357, 466, 467], [357, 468, 467], [357, 469, 15], [357, 470, 545], [357, 474, 73], [357, 481, 529], [357, 483, 529], [357, 484, 73], [357, 487, 529], [357, 488, 571], [357, 489, 571], [357, 491, 467], [357, 497, 73], [357, 502, 15], [357, 503, 73], [357, 505, 426], [357, 508, 409], [357, 510, 571], [357, 511, 571], [357, 512, 409], [357, 513, 409], [357, 514, 409], [357, 515, 426], [357, 516, 426], [357, 517, 426], [357, 518, 73], [357, 519, 73], [357, 520, 443], [357, 521, 467], [357, 522, 467], [357, 524, 73], [357, 527, 529], [357, 528, 529], [357, 537, 613], [357, 538, 467], [357, 539, 545], [357, 544, 409], [357, 545, 39], [357, 547, 571], [357, 548, 545], [357, 549, 73], [357, 550, 73], [357, 552, 467], [357, 553, 15], [357, 554, 15], [357, 556, 545], [357, 557, 409], [357, 558, 426], [357, 559, 15], [357, 567, 571], [357, 575, 529], [357, 577, 467], [357, 579, 571], [357, 580, 409], [357, 581, 467], [357, 583, 73], [357, 585, 409], [357, 586, 15], [357, 588, 571], [357, 589, 571], [357, 591, 426], [357, 593, 73], [357, 594, 571], [357, 595, 467], [357, 596, 545], [357, 597, 529], [357, 598, 529], [357, 599, 73], [357, 602, 73], [357, 604, 529], [357, 605, 73], [357, 606, 73], [357, 610, 613], [357, 615, 73], [357, 620, 571], [357, 621, 15], [357, 623, 426], [357, 624, 73], [357, 625, 73], [357, 629, 529], [357, 632, 426], [357, 634, 73], [357, 635, 15], [357, 636, 467], [357, 637, 571], [357, 638, 571], [357, 641, 15], [357, 642, 529], [357, 643, 409], [357, 646, 73], [357, 647, 73], [357, 648, 409], [357, 649, 15], [357, 719, 39], [358, 371, 613], [358, 425, 613], [358, 458, 613], [358, 459, 613], [358, 460, 613], [358, 461, 613], [358, 462, 613], [358, 463, 613], [358, 537, 613], [358, 610, 613], [359, 362, 30], [359, 366, 457], [359, 387, 470], [359, 399, 30], [359, 409, 39], [359, 424, 39], [359, 425, 545], [359, 428, 470], [359, 448, 545], [359, 455, 457], [359, 469, 30], [359, 486, 470], [359, 488, 99], [359, 489, 99], [359, 502, 96], [359, 505, 457], [359, 510, 99], [359, 511, 99], [359, 515, 457], [359, 516, 457], [359, 530, 470], [359, 545, 39], [359, 547, 99], [359, 553, 96], [359, 555, 39], [359, 558, 457], [359, 559, 96], [359, 561, 97], [359, 567, 99], [359, 574, 470], [359, 579, 99], [359, 586, 30], [359, 588, 99], [359, 589, 99], [359, 591, 457], [359, 603, 97], [359, 612, 470], [359, 620, 99], [359, 628, 470], [359, 635, 30], [359, 637, 99], [359, 641, 96], [359, 649, 96], [359, 712, 39], [361, 425, 73], [361, 448, 73], [361, 450, 647], [361, 459, 460], [361, 461, 460], [361, 463, 460], [361, 537, 460], [361, 545, 73], [361, 555, 73], [361, 561, 448], [361, 603, 448], [361, 610, 460], [361, 684, 672], [362, 366, 456], [362, 394, 413], [362, 395, 41], [362, 397, 479], [362, 405, 413], [362, 406, 413], [362, 409, 473], [362, 410, 413], [362, 411, 413], [362, 412, 413], [362, 414, 413], [362, 416, 413], [362, 417, 133], [362, 418, 413], [362, 420, 413], [362, 421, 413], [362, 422, 413], [362, 425, 11], [362, 436, 546], [362, 448, 11], [362, 455, 456], [362, 457, 456], [362, 470, 96], [362, 476, 479], [362, 481, 64], [362, 485, 479], [362, 488, 511], [362, 489, 511], [362, 499, 479], [362, 501, 479], [362, 505, 456], [362, 506, 479], [362, 510, 511], [362, 512, 413], [362, 514, 413], [362, 515, 456], [362, 516, 456], [362, 519, 15], [362, 527, 64], [362, 539, 30], [362, 544, 413], [362, 545, 11], [362, 547, 511], [362, 548, 30], [362, 555, 15], [362, 556, 30], [362, 557, 413], [362, 558, 456], [362, 561, 502], [362, 562, 479], [362, 567, 511], [362, 579, 511], [362, 580, 413], [362, 585, 413], [362, 588, 511], [362, 589, 511], [362, 591, 456], [362, 598, 64], [362, 603, 294], [362, 604, 64], [362, 609, 479], [362, 620, 511], [362, 623, 456], [362, 629, 64], [362, 642, 64], [362, 643, 413], [362, 644, 133], [362, 689, 320], [363, 366, 531], [363, 395, 582], [363, 396, 582], [363, 403, 627], [363, 425, 458], [363, 426, 531], [363, 429, 582], [363, 448, 458], [363, 453, 531], [363, 454, 531], [363, 455, 531], [363, 456, 531], [363, 457, 531], [363, 459, 462], [363, 460, 462], [363, 461, 462], [363, 462, 458], [363, 463, 462], [363, 481, 627], [363, 487, 627], [363, 488, 638], [363, 489, 638], [363, 492, 582], [363, 505, 531], [363, 510, 638], [363, 511, 638], [363, 515, 531], [363, 516, 531], [363, 517, 531], [363, 527, 627], [363, 528, 627], [363, 537, 462], [363, 540, 582], [363, 547, 638], [363, 558, 531], [363, 567, 638], [363, 575, 627], [363, 579, 638], [363, 584, 582], [363, 588, 638], [363, 589, 638], [363, 591, 531], [363, 592, 582], [363, 597, 627], [363, 598, 627], [363, 601, 582], [363, 604, 627], [363, 608, 582], [363, 610, 462], [363, 616, 582], [363, 620, 638], [363, 623, 531], [363, 629, 627], [363, 632, 531], [363, 633, 582], [363, 637, 638], [363, 642, 627], [366, 393, 375], [366, 395, 531], [366, 399, 456], [366, 409, 426], [366, 417, 244], [366, 424, 426], [366, 425, 426], [366, 428, 531], [366, 429, 531], [366, 430, 531], [366, 431, 531], [366, 432, 531], [366, 433, 531], [366, 434, 531], [366, 435, 531], [366, 448, 426], [366, 449, 518], [366, 469, 456], [366, 494, 531], [366, 503, 518], [366, 530, 531], [366, 532, 531], [366, 539, 457], [366, 545, 426], [366, 548, 457], [366, 551, 531], [366, 553, 456], [366, 555, 426], [366, 556, 457], [366, 559, 456], [366, 561, 426], [366, 574, 531], [366, 582, 531], [366, 586, 456], [366, 592, 531], [366, 593, 518], [366, 594, 531], [366, 600, 531], [366, 603, 426], [366, 612, 531], [366, 618, 531], [366, 621, 531], [366, 622, 531], [366, 625, 531], [366, 626, 531], [366, 627, 531], [366, 628, 531], [366, 631, 531], [366, 635, 531], [366, 638, 531], [366, 641, 531], [366, 644, 244], [366, 649, 531], [366, 712, 426], [367, 658, 390], [368, 409, 39], [368, 424, 39], [368, 425, 545], [368, 448, 545], [368, 488, 99], [368, 489, 99], [368, 510, 99], [368, 511, 99], [368, 545, 39], [368, 547, 99], [368, 555, 39], [368, 561, 545], [368, 567, 99], [368, 579, 99], [368, 588, 99], [368, 589, 99], [368, 603, 545], [368, 620, 99], [368, 637, 99], [368, 712, 39], [369, 409, 473], [369, 417, 15], [369, 425, 11], [369, 448, 11], [369, 519, 15], [369, 545, 11], [369, 555, 15], [369, 561, 11], [369, 603, 11], [369, 644, 15], [371, 383, 613], [371, 386, 613], [371, 409, 613], [371, 424, 613], [371, 425, 613], [371, 426, 613], [371, 427, 613], [371, 442, 613], [371, 443, 613], [371, 448, 613], [371, 545, 613], [371, 555, 613], [371, 561, 613], [371, 571, 613], [371, 603, 613], [371, 706, 613], [371, 711, 613], [371, 712, 613], [375, 480, 533], [376, 409, 473], [376, 417, 473], [376, 519, 473], [376, 555, 473], [376, 644, 473], [376, 653, 316], [379, 395, 551], [379, 433, 551], [379, 532, 551], [381, 463, 610], [381, 488, 620], [381, 510, 620], [381, 537, 610], [381, 547, 620], [381, 579, 620], [381, 588, 620], [381, 589, 620], [383, 425, 613], [383, 458, 613], [383, 459, 613], [383, 460, 613], [383, 461, 613], [383, 462, 613], [383, 463, 613], [383, 488, 571], [383, 489, 571], [383, 510, 571], [383, 511, 571], [383, 537, 613], [383, 547, 571], [383, 567, 571], [383, 579, 571], [383, 588, 571], [383, 589, 571], [383, 594, 571], [383, 610, 613], [383, 620, 571], [383, 637, 571], [383, 638, 571], [384, 395, 483], [384, 396, 483], [384, 436, 404], [384, 439, 617], [384, 461, 459], [384, 463, 459], [384, 494, 617], [384, 507, 617], [384, 537, 459], [384, 540, 483], [384, 542, 230], [384, 543, 230], [384, 546, 404], [384, 561, 31], [384, 582, 483], [384, 601, 483], [384, 603, 31], [384, 608, 483], [384, 610, 459], [384, 616, 483], [384, 626, 404], [384, 628, 483], [384, 631, 483], [384, 633, 483], [386, 425, 613], [386, 458, 613], [386, 459, 613], [386, 460, 613], [386, 461, 613], [386, 462, 613], [386, 463, 613], [386, 488, 571], [386, 489, 571], [386, 510, 571], [386, 511, 571], [386, 537, 613], [386, 547, 571], [386, 567, 571], [386, 579, 571], [386, 588, 571], [386, 589, 571], [386, 594, 571], [386, 610, 613], [386, 620, 571], [386, 637, 571], [386, 638, 571], [387, 387, 149], [387, 394, 643], [387, 395, 551], [387, 406, 643], [387, 410, 643], [387, 411, 643], [387, 412, 643], [387, 414, 643], [387, 416, 643], [387, 417, 643], [387, 418, 643], [387, 420, 643], [387, 421, 643], [387, 422, 643], [387, 425, 458], [387, 428, 149], [387, 433, 551], [387, 448, 458], [387, 459, 462], [387, 460, 462], [387, 461, 462], [387, 462, 458], [387, 463, 462], [387, 486, 149], [387, 503, 449], [387, 514, 643], [387, 525, 149], [387, 530, 149], [387, 532, 551], [387, 537, 462], [387, 539, 470], [387, 544, 643], [387, 548, 470], [387, 556, 470], [387, 558, 401], [387, 561, 10], [387, 574, 149], [387, 578, 149], [387, 580, 643], [387, 585, 643], [387, 591, 401], [387, 603, 10], [387, 610, 462], [387, 612, 149], [387, 628, 149], [388, 395, 551], [388, 425, 409], [388, 433, 551], [388, 448, 409], [388, 532, 551], [388, 545, 409], [388, 555, 409], [388, 561, 409], [388, 568, 508], [388, 570, 508], [388, 573, 508], [388, 603, 409], [388, 712, 409], [389, 409, 473], [389, 417, 473], [389, 519, 473], [389, 555, 473], [389, 644, 473], [390, 464, 467], [390, 465, 467], [390, 466, 467], [390, 468, 467], [390, 491, 467], [390, 521, 467], [390, 522, 467], [390, 538, 467], [390, 552, 467], [390, 577, 467], [390, 581, 467], [390, 595, 467], [390, 636, 467], [391, 658, 392], [393, 425, 73], [393, 448, 73], [393, 450, 647], [393, 459, 460], [393, 461, 460], [393, 463, 460], [393, 537, 460], [393, 545, 73], [393, 555, 73], [393, 561, 448], [393, 603, 448], [393, 610, 460], [393, 686, 168], [394, 399, 413], [394, 425, 409], [394, 436, 542], [394, 448, 409], [394, 469, 413], [394, 481, 412], [394, 494, 438], [394, 502, 413], [394, 527, 412], [394, 528, 423], [394, 530, 643], [394, 542, 438], [394, 543, 542], [394, 545, 409], [394, 546, 542], [394, 553, 413], [394, 555, 409], [394, 559, 413], [394, 561, 409], [394, 568, 508], [394, 570, 508], [394, 573, 508], [394, 574, 643], [394, 586, 413], [394, 597, 423], [394, 598, 412], [394, 603, 409], [394, 604, 412], [394, 626, 542], [394, 628, 643], [394, 629, 412], [394, 635, 413], [394, 641, 413], [394, 642, 412], [394, 649, 413], [394, 712, 409], [395, 395, 582], [395, 396, 582], [395, 399, 41], [395, 403, 627], [395, 404, 483], [395, 426, 531], [395, 428, 2], [395, 429, 582], [395, 430, 582], [395, 431, 582], [395, 432, 582], [395, 433, 582], [395, 434, 582], [395, 435, 582], [395, 436, 431], [395, 453, 531], [395, 454, 531], [395, 455, 531], [395, 456, 531], [395, 457, 531], [395, 469, 41], [395, 481, 627], [395, 486, 2], [395, 487, 627], [395, 488, 638], [395, 489, 638], [395, 492, 2], [395, 494, 582], [395, 496, 483], [395, 502, 41], [395, 505, 531], [395, 510, 638], [395, 511, 638], [395, 515, 531], [395, 516, 531], [395, 517, 531], [395, 527, 627], [395, 528, 627], [395, 530, 551], [395, 540, 582], [395, 541, 483], [395, 546, 626], [395, 547, 638], [395, 553, 41], [395, 554, 551], [395, 558, 531], [395, 559, 41], [395, 563, 551], [395, 567, 638], [395, 574, 551], [395, 575, 627], [395, 578, 551], [395, 579, 638], [395, 584, 582], [395, 586, 41], [395, 587, 483], [395, 588, 638], [395, 589, 638], [395, 591, 531], [395, 592, 582], [395, 597, 627], [395, 598, 627], [395, 600, 551], [395, 601, 2], [395, 604, 627], [395, 607, 483], [395, 608, 582], [395, 612, 582], [395, 616, 582], [395, 618, 551], [395, 620, 638], [395, 621, 551], [395, 622, 582], [395, 623, 531], [395, 625, 582], [395, 626, 582], [395, 628, 551], [395, 629, 627], [395, 631, 582], [395, 632, 531], [395, 633, 582], [395, 635, 41], [395, 637, 638], [395, 641, 41], [395, 642, 627], [395, 649, 551], [396, 403, 483], [396, 404, 483], [396, 428, 582], [396, 429, 582], [396, 430, 582], [396, 431, 582], [396, 432, 582], [396, 433, 582], [396, 434, 582], [396, 435, 582], [396, 481, 483], [396, 487, 483], [396, 494, 582], [396, 496, 483], [396, 527, 483], [396, 528, 483], [396, 530, 582], [396, 541, 483], [396, 574, 582], [396, 575, 483], [396, 587, 483], [396, 592, 582], [396, 597, 483], [396, 598, 483], [396, 600, 582], [396, 604, 483], [396, 607, 483], [396, 612, 582], [396, 621, 582], [396, 622, 582], [396, 625, 582], [396, 626, 582], [396, 628, 582], [396, 629, 483], [396, 631, 582], [396, 635, 582], [396, 641, 582], [396, 642, 483], [396, 649, 582], [397, 399, 479], [397, 469, 479], [397, 480, 533], [397, 586, 479], [397, 635, 479], [398, 425, 73], [398, 448, 73], [398, 450, 647], [398, 459, 460], [398, 461, 460], [398, 463, 460], [398, 537, 460], [398, 545, 73], [398, 555, 73], [398, 561, 448], [398, 603, 448], [398, 610, 460], [399, 405, 413], [399, 406, 413], [399, 409, 473], [399, 410, 413], [399, 411, 413], [399, 412, 413], [399, 414, 413], [399, 416, 413], [399, 417, 133], [399, 418, 413], [399, 420, 413], [399, 421, 413], [399, 422, 413], [399, 425, 11], [399, 436, 546], [399, 448, 11], [399, 455, 456], [399, 457, 456], [399, 470, 96], [399, 476, 479], [399, 481, 64], [399, 485, 479], [399, 488, 511], [399, 489, 511], [399, 499, 479], [399, 501, 479], [399, 505, 456], [399, 506, 479], [399, 510, 511], [399, 512, 413], [399, 514, 413], [399, 515, 456], [399, 516, 456], [399, 519, 15], [399, 527, 64], [399, 539, 30], [399, 544, 413], [399, 545, 11], [399, 547, 511], [399, 548, 30], [399, 555, 15], [399, 556, 30], [399, 557, 413], [399, 558, 456], [399, 561, 502], [399, 562, 479], [399, 567, 511], [399, 579, 511], [399, 580, 413], [399, 585, 413], [399, 588, 511], [399, 589, 511], [399, 591, 456], [399, 598, 64], [399, 603, 294], [399, 604, 64], [399, 609, 479], [399, 620, 511], [399, 623, 456], [399, 629, 64], [399, 642, 64], [399, 643, 413], [399, 644, 133], [402, 504, 567], [402, 561, 31], [402, 603, 31], [402, 681, 171], [403, 409, 529], [403, 417, 529], [403, 428, 627], [403, 429, 627], [403, 430, 627], [403, 431, 627], [403, 432, 627], [403, 433, 627], [403, 434, 627], [403, 435, 627], [403, 473, 529], [403, 488, 487], [403, 489, 487], [403, 494, 627], [403, 510, 487], [403, 511, 487], [403, 519, 529], [403, 530, 627], [403, 540, 483], [403, 547, 487], [403, 555, 529], [403, 567, 487], [403, 574, 627], [403, 579, 487], [403, 582, 627], [403, 588, 487], [403, 589, 487], [403, 592, 627], [403, 600, 627], [403, 601, 483], [403, 608, 483], [403, 612, 627], [403, 616, 483], [403, 620, 487], [403, 621, 627], [403, 622, 627], [403, 625, 627], [403, 626, 627], [403, 628, 627], [403, 631, 627], [403, 633, 483], [403, 635, 627], [403, 637, 487], [403, 638, 627], [403, 641, 627], [403, 644, 529], [403, 649, 627], [404, 436, 230], [404, 439, 617], [404, 494, 617], [404, 507, 617], [404, 540, 483], [404, 542, 230], [404, 543, 230], [404, 546, 230], [404, 582, 483], [404, 601, 483], [404, 608, 483], [404, 616, 483], [404, 626, 230], [404, 628, 483], [404, 631, 483], [404, 633, 483], [405, 425, 409], [405, 436, 438], [405, 448, 409], [405, 469, 413], [405, 481, 423], [405, 494, 438], [405, 502, 413], [405, 527, 423], [405, 528, 423], [405, 542, 438], [405, 543, 438], [405, 545, 409], [405, 546, 438], [405, 553, 413], [405, 555, 409], [405, 559, 413], [405, 561, 409], [405, 568, 508], [405, 570, 508], [405, 573, 508], [405, 586, 413], [405, 597, 423], [405, 598, 423], [405, 603, 409], [405, 604, 423], [405, 626, 438], [405, 629, 423], [405, 635, 413], [405, 641, 413], [405, 642, 423], [405, 649, 413], [405, 712, 409], [406, 425, 409], [406, 436, 542], [406, 448, 409], [406, 469, 413], [406, 481, 412], [406, 494, 438], [406, 502, 413], [406, 527, 412], [406, 528, 423], [406, 530, 643], [406, 542, 438], [406, 543, 542], [406, 545, 409], [406, 546, 542], [406, 553, 413], [406, 555, 409], [406, 559, 413], [406, 561, 409], [406, 568, 508], [406, 570, 508], [406, 573, 508], [406, 574, 643], [406, 586, 413], [406, 597, 423], [406, 598, 412], [406, 603, 409], [406, 604, 412], [406, 626, 542], [406, 628, 643], [406, 629, 412], [406, 635, 413], [406, 641, 413], [406, 642, 412], [406, 649, 413], [406, 712, 409], [407, 464, 467], [407, 465, 467], [407, 466, 467], [407, 468, 467], [407, 491, 467], [407, 521, 467], [407, 522, 467], [407, 538, 467], [407, 552, 467], [407, 577, 467], [407, 581, 467], [407, 595, 467], [407, 636, 467], [408, 425, 409], [408, 448, 409], [408, 545, 409], [408, 555, 409], [408, 561, 409], [408, 568, 508], [408, 570, 508], [408, 573, 508], [408, 603, 409], [408, 712, 409], [409, 425, 613], [409, 434, 473], [409, 449, 443], [409, 454, 426], [409, 455, 426], [409, 456, 426], [409, 457, 426], [409, 458, 613], [409, 459, 613], [409, 460, 613], [409, 461, 613], [409, 462, 613], [409, 463, 613], [409, 464, 467], [409, 465, 467], [409, 466, 467], [409, 468, 467], [409, 469, 473], [409, 470, 39], [409, 481, 529], [409, 483, 529], [409, 487, 529], [409, 488, 571], [409, 489, 571], [409, 491, 467], [409, 502, 473], [409, 503, 443], [409, 505, 426], [409, 510, 571], [409, 511, 571], [409, 515, 426], [409, 516, 426], [409, 517, 426], [409, 518, 443], [409, 520, 443], [409, 521, 467], [409, 522, 467], [409, 527, 529], [409, 528, 529], [409, 537, 613], [409, 538, 467], [409, 539, 39], [409, 545, 39], [409, 547, 571], [409, 548, 39], [409, 552, 467], [409, 553, 473], [409, 554, 473], [409, 556, 39], [409, 558, 426], [409, 559, 473], [409, 567, 571], [409, 575, 529], [409, 577, 467], [409, 579, 571], [409, 581, 467], [409, 586, 473], [409, 588, 571], [409, 589, 571], [409, 591, 426], [409, 593, 443], [409, 594, 571], [409, 595, 467], [409, 596, 39], [409, 597, 529], [409, 598, 529], [409, 604, 529], [409, 610, 613], [409, 620, 571], [409, 621, 473], [409, 623, 426], [409, 629, 529], [409, 632, 426], [409, 635, 473], [409, 636, 467], [409, 637, 571], [409, 638, 571], [409, 641, 473], [409, 642, 529], [409, 649, 473], [409, 719, 39], [410, 425, 409], [410, 436, 542], [410, 448, 409], [410, 469, 413], [410, 481, 412], [410, 494, 438], [410, 502, 413], [410, 527, 412], [410, 528, 423], [410, 530, 643], [410, 542, 438], [410, 543, 542], [410, 545, 409], [410, 546, 542], [410, 553, 413], [410, 555, 409], [410, 559, 413], [410, 561, 409], [410, 568, 508], [410, 570, 508], [410, 573, 508], [410, 574, 643], [410, 586, 413], [410, 597, 423], [410, 598, 412], [410, 603, 409], [410, 604, 412], [410, 626, 542], [410, 628, 643], [410, 629, 412], [410, 635, 413], [410, 641, 413], [410, 642, 412], [410, 649, 413], [410, 712, 409], [411, 425, 409], [411, 436, 542], [411, 448, 409], [411, 469, 413], [411, 481, 412], [411, 494, 438], [411, 502, 413], [411, 527, 412], [411, 528, 423], [411, 530, 643], [411, 542, 438], [411, 543, 542], [411, 545, 409], [411, 546, 542], [411, 553, 413], [411, 555, 409], [411, 559, 413], [411, 561, 409], [411, 568, 508], [411, 570, 508], [411, 573, 508], [411, 574, 643], [411, 586, 413], [411, 597, 423], [411, 598, 412], [411, 603, 409], [411, 604, 412], [411, 626, 542], [411, 628, 643], [411, 629, 412], [411, 635, 413], [411, 641, 413], [411, 642, 412], [411, 649, 413], [411, 712, 409], [412, 425, 409], [412, 436, 542], [412, 448, 409], [412, 469, 413], [412, 481, 423], [412, 494, 438], [412, 502, 413], [412, 527, 423], [412, 528, 423], [412, 530, 643], [412, 542, 438], [412, 543, 542], [412, 545, 409], [412, 546, 542], [412, 553, 413], [412, 555, 409], [412, 559, 413], [412, 561, 409], [412, 568, 508], [412, 570, 508], [412, 573, 508], [412, 574, 643], [412, 586, 413], [412, 597, 423], [412, 598, 423], [412, 603, 409], [412, 604, 423], [412, 626, 542], [412, 628, 643], [412, 629, 423], [412, 635, 413], [412, 641, 413], [412, 642, 423], [412, 649, 413], [412, 712, 409], [413, 425, 409], [413, 436, 438], [413, 448, 409], [413, 481, 423], [413, 494, 438], [413, 527, 423], [413, 528, 423], [413, 542, 438], [413, 543, 438], [413, 545, 409], [413, 546, 438], [413, 555, 409], [413, 561, 409], [413, 568, 508], [413, 570, 508], [413, 573, 508], [413, 597, 423], [413, 598, 423], [413, 603, 409], [413, 604, 423], [413, 626, 438], [413, 629, 423], [413, 642, 423], [413, 712, 409], [414, 425, 409], [414, 436, 542], [414, 448, 409], [414, 469, 413], [414, 481, 412], [414, 494, 438], [414, 502, 413], [414, 527, 412], [414, 528, 423], [414, 530, 643], [414, 542, 438], [414, 543, 542], [414, 545, 409], [414, 546, 542], [414, 553, 413], [414, 555, 409], [414, 559, 413], [414, 561, 409], [414, 568, 508], [414, 570, 508], [414, 573, 508], [414, 574, 643], [414, 586, 413], [414, 597, 423], [414, 598, 412], [414, 603, 409], [414, 604, 412], [414, 626, 542], [414, 628, 643], [414, 629, 412], [414, 635, 413], [414, 641, 413], [414, 642, 412], [414, 649, 413], [414, 712, 409], [416, 425, 409], [416, 436, 542], [416, 448, 409], [416, 469, 413], [416, 481, 412], [416, 494, 438], [416, 502, 413], [416, 527, 412], [416, 528, 423], [416, 530, 643], [416, 542, 438], [416, 543, 542], [416, 545, 409], [416, 546, 542], [416, 553, 413], [416, 555, 409], [416, 559, 413], [416, 561, 409], [416, 568, 508], [416, 570, 508], [416, 573, 508], [416, 574, 643], [416, 586, 413], [416, 597, 423], [416, 598, 412], [416, 603, 409], [416, 604, 412], [416, 626, 542], [416, 628, 643], [416, 629, 412], [416, 635, 413], [416, 641, 413], [416, 642, 412], [416, 649, 413], [416, 712, 409], [417, 425, 409], [417, 434, 15], [417, 436, 542], [417, 448, 409], [417, 449, 593], [417, 464, 467], [417, 465, 467], [417, 466, 467], [417, 468, 272], [417, 469, 133], [417, 481, 529], [417, 483, 529], [417, 487, 529], [417, 491, 467], [417, 494, 438], [417, 502, 15], [417, 503, 593], [417, 505, 244], [417, 516, 244], [417, 521, 467], [417, 522, 467], [417, 527, 529], [417, 528, 529], [417, 530, 643], [417, 538, 272], [417, 542, 438], [417, 543, 542], [417, 545, 409], [417, 546, 542], [417, 548, 215], [417, 552, 272], [417, 553, 15], [417, 554, 15], [417, 555, 409], [417, 556, 215], [417, 558, 244], [417, 559, 15], [417, 561, 409], [417, 568, 508], [417, 570, 508], [417, 573, 508], [417, 574, 643], [417, 575, 529], [417, 577, 467], [417, 581, 467], [417, 586, 133], [417, 591, 244], [417, 595, 467], [417, 597, 529], [417, 598, 529], [417, 603, 409], [417, 604, 529], [417, 621, 15], [417, 626, 542], [417, 628, 643], [417, 629, 529], [417, 635, 133], [417, 636, 467], [417, 641, 15], [417, 642, 529], [417, 649, 15], [417, 712, 409], [418, 425, 409], [418, 436, 542], [418, 448, 409], [418, 469, 413], [418, 481, 412], [418, 494, 438], [418, 502, 413], [418, 527, 412], [418, 528, 423], [418, 530, 643], [418, 542, 438], [418, 543, 542], [418, 545, 409], [418, 546, 542], [418, 553, 413], [418, 555, 409], [418, 559, 413], [418, 561, 409], [418, 568, 508], [418, 570, 508], [418, 573, 508], [418, 574, 643], [418, 586, 413], [418, 597, 423], [418, 598, 412], [418, 603, 409], [418, 604, 412], [418, 626, 542], [418, 628, 643], [418, 629, 412], [418, 635, 413], [418, 641, 413], [418, 642, 412], [418, 649, 413], [418, 712, 409], [419, 425, 409], [419, 448, 409], [419, 545, 409], [419, 555, 409], [419, 561, 409], [419, 568, 508], [419, 570, 508], [419, 573, 508], [419, 603, 409], [419, 712, 409], [420, 425, 409], [420, 436, 542], [420, 448, 409], [420, 469, 413], [420, 481, 412], [420, 494, 438], [420, 502, 413], [420, 527, 412], [420, 528, 423], [420, 530, 643], [420, 542, 438], [420, 543, 542], [420, 545, 409], [420, 546, 542], [420, 553, 413], [420, 555, 409], [420, 559, 413], [420, 561, 409], [420, 568, 508], [420, 570, 508], [420, 573, 508], [420, 574, 643], [420, 586, 413], [420, 597, 423], [420, 598, 412], [420, 603, 409], [420, 604, 412], [420, 626, 542], [420, 628, 643], [420, 629, 412], [420, 635, 413], [420, 641, 413], [420, 642, 412], [420, 649, 413], [420, 712, 409], [421, 425, 409], [421, 436, 542], [421, 448, 409], [421, 469, 413], [421, 481, 412], [421, 494, 438], [421, 502, 413], [421, 527, 412], [421, 528, 423], [421, 530, 643], [421, 542, 438], [421, 543, 542], [421, 545, 409], [421, 546, 542], [421, 553, 413], [421, 555, 409], [421, 559, 413], [421, 561, 409], [421, 568, 508], [421, 570, 508], [421, 573, 508], [421, 574, 643], [421, 586, 413], [421, 597, 423], [421, 598, 412], [421, 603, 409], [421, 604, 412], [421, 626, 542], [421, 628, 643], [421, 629, 412], [421, 635, 413], [421, 641, 413], [421, 642, 412], [421, 649, 413], [421, 712, 409], [422, 425, 409], [422, 436, 542], [422, 448, 409], [422, 469, 413], [422, 481, 412], [422, 494, 438], [422, 502, 413], [422, 527, 412], [422, 528, 423], [422, 530, 643], [422, 542, 438], [422, 543, 542], [422, 545, 409], [422, 546, 542], [422, 553, 413], [422, 555, 409], [422, 559, 413], [422, 561, 409], [422, 568, 508], [422, 570, 508], [422, 573, 508], [422, 574, 643], [422, 586, 413], [422, 597, 423], [422, 598, 412], [422, 603, 409], [422, 604, 412], [422, 626, 542], [422, 628, 643], [422, 629, 412], [422, 635, 413], [422, 641, 413], [422, 642, 412], [422, 649, 413], [422, 712, 409], [423, 425, 409], [423, 448, 409], [423, 545, 409], [423, 555, 409], [423, 561, 409], [423, 568, 508], [423, 570, 508], [423, 573, 508], [423, 603, 409], [423, 712, 409], [424, 425, 613], [424, 449, 443], [424, 454, 426], [424, 455, 426], [424, 456, 426], [424, 457, 426], [424, 458, 613], [424, 459, 613], [424, 460, 613], [424, 461, 613], [424, 462, 613], [424, 463, 613], [424, 470, 39], [424, 488, 571], [424, 489, 571], [424, 503, 443], [424, 505, 426], [424, 510, 571], [424, 511, 571], [424, 515, 426], [424, 516, 426], [424, 517, 426], [424, 518, 443], [424, 520, 443], [424, 537, 613], [424, 539, 39], [424, 545, 39], [424, 547, 571], [424, 548, 39], [424, 556, 39], [424, 558, 426], [424, 567, 571], [424, 579, 571], [424, 588, 571], [424, 589, 571], [424, 591, 426], [424, 593, 443], [424, 594, 571], [424, 596, 39], [424, 610, 613], [424, 620, 571], [424, 623, 426], [424, 632, 426], [424, 637, 571], [424, 638, 571], [424, 719, 39], [425, 425, 613], [425, 426, 613], [425, 427, 613], [425, 428, 458], [425, 430, 73], [425, 431, 73], [425, 432, 73], [425, 433, 458], [425, 435, 73], [425, 438, 409], [425, 441, 409], [425, 442, 613], [425, 443, 613], [425, 444, 73], [425, 445, 73], [425, 446, 73], [425, 448, 613], [425, 449, 73], [425, 450, 73], [425, 451, 73], [425, 452, 73], [425, 454, 426], [425, 455, 426], [425, 456, 426], [425, 457, 426], [425, 458, 613], [425, 459, 613], [425, 460, 613], [425, 461, 613], [425, 462, 613], [425, 463, 613], [425, 469, 11], [425, 470, 545], [425, 474, 73], [425, 484, 73], [425, 486, 458], [425, 488, 571], [425, 489, 571], [425, 493, 458], [425, 495, 458], [425, 497, 73], [425, 502, 11], [425, 503, 73], [425, 505, 426], [425, 508, 409], [425, 510, 571], [425, 511, 571], [425, 512, 409], [425, 513, 409], [425, 514, 409], [425, 515, 426], [425, 516, 426], [425, 517, 426], [425, 518, 73], [425, 519, 73], [425, 520, 443], [425, 524, 73], [425, 525, 458], [425, 530, 458], [425, 537, 613], [425, 539, 545], [425, 544, 409], [425, 545, 613], [425, 547, 571], [425, 548, 545], [425, 549, 73], [425, 550, 73], [425, 553, 11], [425, 554, 11], [425, 555, 613], [425, 556, 545], [425, 557, 409], [425, 558, 426], [425, 559, 11], [425, 561, 613], [425, 567, 571], [425, 571, 613], [425, 574, 458], [425, 578, 458], [425, 579, 571], [425, 580, 409], [425, 583, 73], [425, 585, 409], [425, 586, 11], [425, 588, 571], [425, 589, 571], [425, 591, 426], [425, 593, 73], [425, 594, 571], [425, 596, 545], [425, 599, 73], [425, 602, 73], [425, 603, 613], [425, 605, 73], [425, 606, 73], [425, 610, 613], [425, 612, 458], [425, 615, 73], [425, 619, 458], [425, 620, 571], [425, 621, 11], [425, 622, 458], [425, 623, 426], [425, 624, 73], [425, 625, 73], [425, 628, 458], [425, 631, 458], [425, 632, 426], [425, 634, 73], [425, 635, 11], [425, 637, 571], [425, 638, 571], [425, 641, 11], [425, 643, 409], [425, 646, 73], [425, 647, 73], [425, 648, 409], [425, 649, 11], [425, 706, 613], [425, 711, 613], [425, 712, 613], [425, 719, 39], [426, 428, 531], [426, 429, 531], [426, 430, 531], [426, 431, 531], [426, 432, 531], [426, 433, 531], [426, 434, 531], [426, 435, 531], [426, 458, 613], [426, 459, 613], [426, 460, 613], [426, 461, 613], [426, 462, 613], [426, 463, 613], [426, 488, 571], [426, 489, 571], [426, 494, 531], [426, 510, 571], [426, 511, 571], [426, 530, 531], [426, 532, 531], [426, 537, 613], [426, 547, 571], [426, 551, 531], [426, 567, 571], [426, 574, 531], [426, 579, 571], [426, 582, 531], [426, 588, 571], [426, 589, 571], [426, 592, 531], [426, 594, 571], [426, 600, 531], [426, 610, 613], [426, 612, 531], [426, 618, 531], [426, 620, 571], [426, 621, 531], [426, 622, 531], [426, 625, 531], [426, 626, 531], [426, 627, 531], [426, 628, 531], [426, 631, 531], [426, 635, 531], [426, 637, 571], [426, 638, 571], [426, 641, 531], [426, 649, 531], [427, 458, 613], [427, 459, 613], [427, 460, 613], [427, 461, 613], [427, 462, 613], [427, 463, 613], [427, 537, 613], [427, 610, 613], [428, 429, 582], [428, 436, 431], [428, 448, 458], [428, 453, 531], [428, 454, 531], [428, 455, 531], [428, 456, 531], [428, 457, 531], [428, 459, 462], [428, 460, 462], [428, 461, 462], [428, 462, 458], [428, 463, 462], [428, 481, 627], [428, 487, 627], [428, 488, 638], [428, 489, 638], [428, 492, 582], [428, 503, 449], [428, 505, 531], [428, 510, 638], [428, 511, 638], [428, 515, 531], [428, 516, 531], [428, 517, 531], [428, 527, 627], [428, 528, 627], [428, 537, 462], [428, 539, 470], [428, 540, 582], [428, 546, 626], [428, 547, 638], [428, 548, 470], [428, 556, 470], [428, 558, 531], [428, 567, 638], [428, 575, 627], [428, 579, 638], [428, 584, 582], [428, 588, 638], [428, 589, 638], [428, 591, 531], [428, 592, 582], [428, 597, 627], [428, 598, 627], [428, 601, 582], [428, 604, 627], [428, 608, 582], [428, 610, 462], [428, 616, 582], [428, 620, 638], [428, 623, 531], [428, 629, 627], [428, 632, 531], [428, 633, 582], [428, 637, 638], [428, 642, 627], [428, 649, 495], [428, 658, 433], [429, 429, 582], [429, 430, 582], [429, 431, 582], [429, 432, 582], [429, 433, 582], [429, 434, 582], [429, 435, 582], [429, 436, 431], [429, 453, 531], [429, 454, 531], [429, 455, 531], [429, 456, 531], [429, 457, 531], [429, 481, 627], [429, 487, 627], [429, 488, 638], [429, 489, 638], [429, 492, 582], [429, 494, 582], [429, 505, 531], [429, 510, 638], [429, 511, 638], [429, 515, 531], [429, 516, 531], [429, 517, 531], [429, 527, 627], [429, 528, 627], [429, 530, 582], [429, 540, 582], [429, 546, 626], [429, 547, 638], [429, 558, 531], [429, 567, 638], [429, 574, 582], [429, 575, 627], [429, 579, 638], [429, 584, 582], [429, 588, 638], [429, 589, 638], [429, 591, 531], [429, 592, 582], [429, 597, 627], [429, 598, 627], [429, 600, 582], [429, 601, 582], [429, 604, 627], [429, 608, 582], [429, 612, 582], [429, 616, 582], [429, 620, 638], [429, 621, 582], [429, 622, 582], [429, 623, 531], [429, 625, 582], [429, 626, 582], [429, 628, 582], [429, 629, 627], [429, 631, 582], [429, 632, 531], [429, 633, 582], [429, 635, 582], [429, 637, 638], [429, 641, 582], [429, 642, 627], [429, 649, 495], [430, 448, 73], [430, 450, 647], [430, 453, 531], [430, 454, 531], [430, 455, 531], [430, 456, 531], [430, 457, 531], [430, 481, 627], [430, 487, 627], [430, 488, 638], [430, 489, 638], [430, 492, 582], [430, 505, 531], [430, 510, 638], [430, 511, 638], [430, 515, 531], [430, 516, 531], [430, 517, 531], [430, 527, 627], [430, 528, 627], [430, 540, 582], [430, 545, 73], [430, 547, 638], [430, 555, 73], [430, 558, 531], [430, 561, 448], [430, 567, 638], [430, 575, 627], [430, 579, 638], [430, 584, 582], [430, 588, 638], [430, 589, 638], [430, 591, 531], [430, 592, 582], [430, 597, 627], [430, 598, 627], [430, 601, 582], [430, 603, 448], [430, 604, 627], [430, 608, 582], [430, 616, 582], [430, 620, 638], [430, 623, 531], [430, 629, 627], [430, 632, 531], [430, 633, 582], [430, 637, 638], [430, 642, 627], [431, 436, 251], [431, 448, 73], [431, 450, 647], [431, 453, 531], [431, 454, 531], [431, 455, 531], [431, 456, 531], [431, 457, 531], [431, 459, 460], [431, 461, 460], [431, 463, 460], [431, 481, 627], [431, 487, 627], [431, 488, 638], [431, 489, 638], [431, 492, 582], [431, 505, 531], [431, 510, 638], [431, 511, 638], [431, 515, 531], [431, 516, 531], [431, 517, 531], [431, 527, 627], [431, 528, 627], [431, 537, 460], [431, 540, 582], [431, 545, 73], [431, 546, 626], [431, 547, 638], [431, 555, 73], [431, 558, 531], [431, 561, 448], [431, 567, 638], [431, 575, 627], [431, 579, 638], [431, 584, 582], [431, 588, 638], [431, 589, 638], [431, 591, 531], [431, 592, 582], [431, 597, 627], [431, 598, 627], [431, 601, 582], [431, 603, 448], [431, 604, 627], [431, 608, 582], [431, 610, 460], [431, 616, 582], [431, 620, 638], [431, 623, 531], [431, 629, 627], [431, 632, 531], [431, 633, 582], [431, 637, 638], [431, 642, 627], [432, 436, 431], [432, 446, 430], [432, 448, 73], [432, 450, 647], [432, 453, 531], [432, 454, 531], [432, 455, 531], [432, 456, 531], [432, 457, 531], [432, 459, 460], [432, 461, 460], [432, 463, 460], [432, 481, 627], [432, 487, 627], [432, 488, 638], [432, 489, 638], [432, 492, 582], [432, 505, 531], [432, 510, 638], [432, 511, 638], [432, 515, 531], [432, 516, 531], [432, 517, 531], [432, 527, 627], [432, 528, 627], [432, 537, 460], [432, 540, 582], [432, 545, 73], [432, 546, 626], [432, 547, 638], [432, 555, 73], [432, 558, 531], [432, 561, 448], [432, 567, 638], [432, 575, 627], [432, 579, 638], [432, 584, 582], [432, 588, 638], [432, 589, 638], [432, 591, 531], [432, 592, 582], [432, 597, 627], [432, 598, 627], [432, 601, 582], [432, 603, 448], [432, 604, 627], [432, 608, 582], [432, 610, 460], [432, 616, 582], [432, 620, 638], [432, 623, 531], [432, 629, 627], [432, 632, 531], [432, 633, 582], [432, 637, 638], [432, 642, 627], [433, 448, 458], [433, 453, 531], [433, 454, 531], [433, 455, 531], [433, 456, 531], [433, 457, 531], [433, 459, 462], [433, 460, 462], [433, 461, 462], [433, 462, 458], [433, 463, 462], [433, 481, 627], [433, 487, 627], [433, 488, 638], [433, 489, 638], [433, 492, 582], [433, 505, 531], [433, 510, 638], [433, 511, 638], [433, 515, 531], [433, 516, 531], [433, 517, 531], [433, 527, 627], [433, 528, 627], [433, 530, 551], [433, 537, 462], [433, 540, 582], [433, 547, 638], [433, 554, 551], [433, 558, 531], [433, 563, 551], [433, 567, 638], [433, 574, 551], [433, 575, 627], [433, 578, 551], [433, 579, 638], [433, 584, 582], [433, 588, 638], [433, 589, 638], [433, 591, 531], [433, 592, 582], [433, 597, 627], [433, 598, 627], [433, 600, 551], [433, 601, 582], [433, 604, 627], [433, 608, 582], [433, 610, 462], [433, 616, 582], [433, 618, 551], [433, 620, 638], [433, 621, 551], [433, 623, 531], [433, 628, 551], [433, 629, 627], [433, 632, 531], [433, 633, 582], [433, 637, 638], [433, 642, 627], [433, 649, 551], [433, 681, 307], [434, 453, 531], [434, 454, 531], [434, 455, 531], [434, 456, 531], [434, 457, 531], [434, 481, 627], [434, 487, 627], [434, 488, 638], [434, 489, 638], [434, 492, 582], [434, 505, 531], [434, 510, 638], [434, 511, 638], [434, 515, 531], [434, 516, 531], [434, 517, 531], [434, 519, 15], [434, 527, 627], [434, 528, 627], [434, 540, 582], [434, 547, 638], [434, 555, 15], [434, 558, 531], [434, 567, 638], [434, 575, 627], [434, 579, 638], [434, 584, 582], [434, 588, 638], [434, 589, 638], [434, 591, 531], [434, 592, 582], [434, 597, 627], [434, 598, 627], [434, 601, 582], [434, 604, 627], [434, 608, 582], [434, 616, 582], [434, 620, 638], [434, 623, 531], [434, 629, 627], [434, 632, 531], [434, 633, 582], [434, 637, 638], [434, 642, 627], [434, 644, 15], [434, 653, 316], [435, 436, 626], [435, 448, 73], [435, 450, 647], [435, 453, 531], [435, 454, 531], [435, 455, 531], [435, 456, 531], [435, 457, 531], [435, 459, 460], [435, 461, 460], [435, 463, 460], [435, 481, 627], [435, 487, 627], [435, 488, 638], [435, 489, 638], [435, 492, 582], [435, 505, 531], [435, 510, 638], [435, 511, 638], [435, 515, 531], [435, 516, 531], [435, 517, 531], [435, 527, 627], [435, 528, 627], [435, 537, 460], [435, 540, 582], [435, 545, 73], [435, 546, 626], [435, 547, 638], [435, 555, 73], [435, 558, 531], [435, 561, 448], [435, 567, 638], [435, 575, 627], [435, 579, 638], [435, 584, 582], [435, 588, 638], [435, 589, 638], [435, 591, 531], [435, 592, 582], [435, 597, 627], [435, 598, 627], [435, 601, 582], [435, 603, 448], [435, 604, 627], [435, 608, 582], [435, 610, 460], [435, 616, 582], [435, 620, 638], [435, 623, 531], [435, 629, 627], [435, 632, 531], [435, 633, 582], [435, 637, 638], [435, 642, 627], [436, 469, 546], [436, 481, 404], [436, 488, 440], [436, 492, 440], [436, 494, 440], [436, 496, 404], [436, 512, 438], [436, 514, 542], [436, 527, 404], [436, 528, 617], [436, 530, 431], [436, 541, 404], [436, 544, 542], [436, 548, 539], [436, 556, 539], [436, 557, 438], [436, 574, 431], [436, 580, 542], [436, 585, 542], [436, 586, 546], [436, 587, 404], [436, 592, 431], [436, 597, 617], [436, 598, 404], [436, 600, 431], [436, 604, 404], [436, 607, 404], [436, 612, 431], [436, 628, 431], [436, 629, 404], [436, 635, 546], [436, 642, 404], [436, 643, 542], [438, 448, 409], [438, 481, 423], [438, 527, 423], [438, 528, 423], [438, 545, 409], [438, 555, 409], [438, 561, 409], [438, 568, 508], [438, 570, 508], [438, 573, 508], [438, 597, 423], [438, 598, 423], [438, 603, 409], [438, 604, 423], [438, 629, 423], [438, 642, 423], [438, 712, 409], [439, 481, 617], [439, 488, 440], [439, 492, 440], [439, 494, 440], [439, 496, 617], [439, 527, 617], [439, 528, 617], [439, 541, 617], [439, 587, 617], [439, 597, 617], [439, 598, 617], [439, 604, 617], [439, 607, 617], [439, 629, 617], [439, 642, 617], [441, 448, 409], [441, 545, 409], [441, 555, 409], [441, 561, 409], [441, 603, 409], [441, 712, 409], [442, 458, 613], [442, 459, 613], [442, 460, 613], [442, 461, 613], [442, 462, 613], [442, 463, 613], [442, 537, 613], [442, 610, 613], [443, 458, 613], [443, 459, 613], [443, 460, 613], [443, 461, 613], [443, 462, 613], [443, 463, 613], [443, 488, 571], [443, 489, 571], [443, 510, 571], [443, 511, 571], [443, 537, 613], [443, 547, 571], [443, 567, 571], [443, 579, 571], [443, 588, 571], [443, 589, 571], [443, 594, 571], [443, 610, 613], [443, 620, 571], [443, 637, 571], [443, 638, 571], [444, 448, 73], [444, 450, 647], [444, 459, 460], [444, 461, 460], [444, 463, 460], [444, 537, 460], [444, 545, 73], [444, 555, 73], [444, 561, 448], [444, 603, 448], [444, 610, 460], [445, 448, 73], [445, 450, 647], [445, 459, 460], [445, 461, 460], [445, 463, 460], [445, 537, 460], [445, 545, 73], [445, 555, 73], [445, 561, 448], [445, 603, 448], [445, 610, 460], [446, 448, 73], [446, 450, 647], [446, 459, 460], [446, 461, 460], [446, 463, 460], [446, 537, 460], [446, 545, 73], [446, 555, 73], [446, 561, 448], [446, 603, 448], [446, 610, 460], [448, 449, 73], [448, 450, 73], [448, 451, 73], [448, 452, 73], [448, 454, 426], [448, 455, 426], [448, 456, 426], [448, 457, 426], [448, 458, 613], [448, 459, 613], [448, 460, 613], [448, 461, 613], [448, 462, 613], [448, 463, 613], [448, 469, 11], [448, 470, 545], [448, 474, 73], [448, 484, 73], [448, 486, 458], [448, 488, 571], [448, 489, 571], [448, 493, 458], [448, 495, 458], [448, 497, 73], [448, 502, 11], [448, 503, 73], [448, 505, 426], [448, 508, 409], [448, 510, 571], [448, 511, 571], [448, 512, 409], [448, 513, 409], [448, 514, 409], [448, 515, 426], [448, 516, 426], [448, 517, 426], [448, 518, 73], [448, 519, 73], [448, 520, 443], [448, 524, 73], [448, 525, 458], [448, 530, 458], [448, 537, 613], [448, 539, 545], [448, 544, 409], [448, 545, 39], [448, 547, 571], [448, 548, 545], [448, 549, 73], [448, 550, 73], [448, 553, 11], [448, 554, 11], [448, 556, 545], [448, 557, 409], [448, 558, 426], [448, 559, 11], [448, 567, 571], [448, 574, 458], [448, 578, 458], [448, 579, 571], [448, 580, 409], [448, 583, 73], [448, 585, 409], [448, 586, 11], [448, 588, 571], [448, 589, 571], [448, 591, 426], [448, 593, 73], [448, 594, 571], [448, 596, 545], [448, 599, 73], [448, 602, 73], [448, 605, 73], [448, 606, 73], [448, 610, 613], [448, 612, 458], [448, 615, 73], [448, 619, 458], [448, 620, 571], [448, 621, 11], [448, 622, 458], [448, 623, 426], [448, 624, 73], [448, 625, 73], [448, 628, 458], [448, 631, 458], [448, 632, 426], [448, 634, 73], [448, 635, 11], [448, 637, 571], [448, 638, 571], [448, 641, 11], [448, 643, 409], [448, 646, 73], [448, 647, 73], [448, 648, 409], [448, 649, 11], [448, 719, 39], [449, 450, 647], [449, 455, 518], [449, 456, 518], [449, 457, 518], [449, 459, 460], [449, 461, 460], [449, 463, 460], [449, 464, 520], [449, 466, 520], [449, 468, 520], [449, 491, 520], [449, 505, 518], [449, 515, 518], [449, 516, 518], [449, 517, 518], [449, 537, 460], [449, 538, 520], [449, 545, 73], [449, 552, 520], [449, 555, 73], [449, 558, 518], [449, 561, 448], [449, 577, 520], [449, 581, 520], [449, 591, 518], [449, 595, 520], [449, 603, 448], [449, 610, 460], [449, 623, 518], [449, 636, 520], [449, 644, 593], [449, 712, 443], [450, 450, 647], [450, 451, 647], [450, 452, 647], [450, 459, 460], [450, 461, 460], [450, 463, 460], [450, 474, 647], [450, 484, 647], [450, 497, 647], [450, 503, 647], [450, 518, 647], [450, 524, 647], [450, 537, 460], [450, 545, 73], [450, 549, 647], [450, 550, 647], [450, 555, 73], [450, 561, 448], [450, 583, 647], [450, 593, 647], [450, 602, 647], [450, 603, 448], [450, 605, 647], [450, 606, 647], [450, 610, 460], [450, 615, 647], [450, 634, 647], [450, 646, 647], [451, 459, 460], [451, 461, 460], [451, 463, 460], [451, 537, 460], [451, 545, 73], [451, 555, 73], [451, 561, 448], [451, 603, 448], [451, 610, 460], [452, 459, 460], [452, 461, 460], [452, 463, 460], [452, 537, 460], [452, 545, 73], [452, 555, 73], [452, 561, 448], [452, 603, 448], [452, 610, 460], [453, 494, 531], [453, 530, 531], [453, 532, 531], [453, 551, 531], [453, 574, 531], [453, 582, 531], [453, 592, 531], [453, 594, 531], [453, 600, 531], [453, 612, 531], [453, 618, 531], [453, 621, 531], [453, 622, 531], [453, 625, 531], [453, 626, 531], [453, 627, 531], [453, 628, 531], [453, 631, 531], [453, 635, 531], [453, 638, 531], [453, 641, 531], [453, 649, 531], [454, 494, 531], [454, 530, 531], [454, 532, 531], [454, 545, 426], [454, 551, 531], [454, 555, 426], [454, 561, 426], [454, 574, 531], [454, 582, 531], [454, 592, 531], [454, 594, 531], [454, 600, 531], [454, 603, 426], [454, 612, 531], [454, 618, 531], [454, 621, 531], [454, 622, 531], [454, 625, 531], [454, 626, 531], [454, 627, 531], [454, 628, 531], [454, 631, 531], [454, 635, 531], [454, 638, 531], [454, 641, 531], [454, 649, 531], [454, 712, 426], [455, 469, 456], [455, 494, 531], [455, 503, 518], [455, 530, 531], [455, 532, 531], [455, 539, 457], [455, 545, 426], [455, 548, 457], [455, 551, 531], [455, 553, 456], [455, 555, 426], [455, 556, 457], [455, 559, 456], [455, 561, 426], [455, 574, 531], [455, 582, 531], [455, 586, 456], [455, 592, 531], [455, 593, 518], [455, 594, 531], [455, 600, 531], [455, 603, 426], [455, 612, 531], [455, 618, 531], [455, 621, 531], [455, 622, 531], [455, 625, 531], [455, 626, 531], [455, 627, 531], [455, 628, 531], [455, 631, 531], [455, 635, 531], [455, 638, 531], [455, 641, 531], [455, 649, 531], [455, 712, 426], [456, 494, 531], [456, 503, 518], [456, 530, 531], [456, 532, 531], [456, 545, 426], [456, 551, 531], [456, 555, 426], [456, 561, 426], [456, 574, 531], [456, 582, 531], [456, 592, 531], [456, 593, 518], [456, 594, 531], [456, 600, 531], [456, 603, 426], [456, 612, 531], [456, 618, 531], [456, 621, 531], [456, 622, 531], [456, 625, 531], [456, 626, 531], [456, 627, 531], [456, 628, 531], [456, 631, 531], [456, 635, 531], [456, 638, 531], [456, 641, 531], [456, 649, 531], [456, 712, 426], [457, 469, 456], [457, 494, 531], [457, 503, 518], [457, 530, 531], [457, 532, 531], [457, 545, 426], [457, 551, 531], [457, 553, 456], [457, 555, 426], [457, 559, 456], [457, 561, 426], [457, 574, 531], [457, 582, 531], [457, 586, 456], [457, 592, 531], [457, 593, 518], [457, 594, 531], [457, 600, 531], [457, 603, 426], [457, 612, 531], [457, 618, 531], [457, 621, 531], [457, 622, 531], [457, 625, 531], [457, 626, 531], [457, 627, 531], [457, 628, 531], [457, 631, 531], [457, 635, 531], [457, 638, 531], [457, 641, 531], [457, 649, 531], [457, 712, 426], [458, 545, 613], [458, 555, 613], [458, 561, 613], [458, 571, 613], [458, 603, 613], [458, 706, 613], [458, 711, 613], [458, 712, 613], [459, 474, 460], [459, 484, 460], [459, 486, 462], [459, 493, 458], [459, 495, 458], [459, 497, 460], [459, 503, 460], [459, 524, 460], [459, 525, 462], [459, 530, 462], [459, 545, 613], [459, 549, 460], [459, 550, 460], [459, 555, 613], [459, 561, 425], [459, 571, 613], [459, 574, 462], [459, 578, 462], [459, 583, 460], [459, 602, 460], [459, 603, 425], [459, 605, 460], [459, 606, 460], [459, 612, 462], [459, 615, 460], [459, 619, 458], [459, 622, 458], [459, 628, 462], [459, 631, 458], [459, 634, 460], [459, 646, 460], [459, 706, 613], [459, 711, 613], [459, 712, 613], [460, 486, 462], [460, 493, 458], [460, 495, 458], [460, 525, 462], [460, 530, 462], [460, 545, 613], [460, 555, 613], [460, 561, 425], [460, 571, 613], [460, 574, 462], [460, 578, 462], [460, 603, 425], [460, 612, 462], [460, 619, 458], [460, 622, 458], [460, 628, 462], [460, 631, 458], [460, 706, 613], [460, 711, 613], [460, 712, 613], [461, 474, 460], [461, 481, 459], [461, 484, 460], [461, 486, 462], [461, 493, 458], [461, 495, 458], [461, 496, 459], [461, 497, 460], [461, 503, 460], [461, 524, 460], [461, 525, 462], [461, 527, 459], [461, 530, 462], [461, 541, 459], [461, 545, 613], [461, 549, 460], [461, 550, 460], [461, 555, 613], [461, 561, 425], [461, 571, 613], [461, 574, 462], [461, 578, 462], [461, 583, 460], [461, 598, 459], [461, 602, 460], [461, 603, 425], [461, 604, 459], [461, 605, 460], [461, 606, 460], [461, 612, 462], [461, 615, 460], [461, 619, 458], [461, 622, 458], [461, 628, 462], [461, 629, 459], [461, 631, 458], [461, 634, 460], [461, 642, 459], [461, 646, 460], [461, 706, 613], [461, 711, 613], [461, 712, 613], [462, 486, 458], [462, 493, 458], [462, 495, 458], [462, 525, 458], [462, 530, 458], [462, 545, 613], [462, 555, 613], [462, 561, 425], [462, 571, 613], [462, 574, 458], [462, 578, 458], [462, 603, 425], [462, 612, 458], [462, 619, 458], [462, 622, 458], [462, 628, 458], [462, 631, 458], [462, 706, 613], [462, 711, 613], [462, 712, 613], [463, 474, 460], [463, 475, 610], [463, 481, 459], [463, 484, 460], [463, 486, 462], [463, 493, 458], [463, 495, 458], [463, 496, 459], [463, 497, 460], [463, 503, 460], [463, 524, 460], [463, 525, 462], [463, 527, 459], [463, 530, 462], [463, 536, 610], [463, 541, 459], [463, 545, 613], [463, 549, 460], [463, 550, 460], [463, 555, 613], [463, 561, 425], [463, 571, 613], [463, 574, 462], [463, 578, 462], [463, 583, 460], [463, 590, 610], [463, 598, 459], [463, 602, 460], [463, 603, 425], [463, 604, 459], [463, 605, 460], [463, 606, 460], [463, 612, 462], [463, 615, 460], [463, 619, 458], [463, 622, 458], [463, 628, 462], [463, 629, 459], [463, 631, 458], [463, 634, 460], [463, 642, 459], [463, 646, 460], [463, 706, 613], [463, 711, 613], [463, 712, 613], [464, 473, 467], [464, 503, 520], [464, 518, 520], [464, 519, 467], [464, 555, 467], [464, 593, 520], [464, 644, 467], [464, 683, 672], [464, 714, 467], [465, 473, 467], [465, 519, 467], [465, 555, 467], [465, 644, 467], [465, 683, 672], [465, 714, 467], [466, 473, 467], [466, 503, 520], [466, 518, 520], [466, 519, 467], [466, 555, 467], [466, 593, 520], [466, 644, 467], [466, 683, 672], [466, 714, 467], [468, 473, 467], [468, 486, 117], [468, 503, 520], [468, 518, 520], [468, 519, 467], [468, 555, 467], [468, 593, 520], [468, 644, 272], [468, 683, 672], [468, 714, 467], [469, 470, 96], [469, 475, 485], [469, 476, 479], [469, 481, 64], [469, 485, 479], [469, 488, 511], [469, 489, 511], [469, 499, 479], [469, 501, 479], [469, 505, 456], [469, 506, 479], [469, 510, 511], [469, 512, 413], [469, 514, 413], [469, 515, 456], [469, 516, 456], [469, 519, 15], [469, 527, 64], [469, 539, 30], [469, 544, 413], [469, 545, 11], [469, 547, 511], [469, 548, 30], [469, 555, 15], [469, 556, 30], [469, 557, 413], [469, 558, 456], [469, 561, 502], [469, 562, 479], [469, 567, 511], [469, 579, 511], [469, 580, 413], [469, 585, 413], [469, 588, 511], [469, 589, 511], [469, 591, 456], [469, 598, 64], [469, 603, 294], [469, 604, 64], [469, 609, 479], [469, 620, 511], [469, 623, 456], [469, 629, 64], [469, 642, 64], [469, 643, 413], [469, 644, 133], [470, 488, 99], [470, 489, 99], [470, 502, 96], [470, 510, 99], [470, 511, 99], [470, 545, 39], [470, 547, 99], [470, 553, 96], [470, 555, 39], [470, 559, 96], [470, 561, 97], [470, 567, 99], [470, 579, 99], [470, 586, 96], [470, 588, 99], [470, 589, 99], [470, 603, 97], [470, 620, 99], [470, 635, 96], [470, 637, 99], [470, 641, 96], [470, 649, 96], [470, 712, 39], [473, 481, 529], [473, 483, 529], [473, 487, 529], [473, 491, 467], [473, 521, 467], [473, 522, 467], [473, 527, 529], [473, 528, 529], [473, 538, 467], [473, 552, 467], [473, 575, 529], [473, 577, 467], [473, 581, 467], [473, 595, 467], [473, 597, 529], [473, 598, 529], [473, 604, 529], [473, 629, 529], [473, 636, 467], [473, 642, 529], [474, 537, 460], [474, 545, 73], [474, 555, 73], [474, 561, 448], [474, 603, 448], [474, 610, 460], [475, 488, 620], [475, 510, 620], [475, 537, 610], [475, 547, 620], [475, 579, 620], [475, 588, 620], [475, 589, 620], [476, 480, 533], [476, 586, 479], [476, 635, 479], [477, 480, 533], [478, 480, 533], [479, 480, 533], [480, 480, 533], [480, 485, 533], [480, 499, 533], [480, 501, 533], [480, 506, 533], [480, 534, 533], [480, 535, 533], [480, 562, 533], [480, 576, 533], [480, 609, 533], [480, 614, 533], [480, 640, 533], [481, 488, 487], [481, 489, 487], [481, 494, 627], [481, 503, 193], [481, 507, 617], [481, 510, 487], [481, 511, 487], [481, 512, 423], [481, 514, 423], [481, 519, 529], [481, 530, 627], [481, 537, 459], [481, 540, 483], [481, 542, 230], [481, 543, 230], [481, 544, 412], [481, 546, 404], [481, 547, 487], [481, 553, 64], [481, 555, 529], [481, 557, 423], [481, 559, 64], [481, 567, 487], [481, 574, 627], [481, 579, 487], [481, 580, 412], [481, 582, 627], [481, 585, 412], [481, 586, 64], [481, 588, 487], [481, 589, 487], [481, 592, 627], [481, 600, 627], [481, 601, 483], [481, 608, 483], [481, 610, 459], [481, 612, 627], [481, 616, 483], [481, 620, 487], [481, 621, 627], [481, 622, 627], [481, 625, 627], [481, 626, 627], [481, 628, 627], [481, 631, 627], [481, 633, 483], [481, 635, 627], [481, 637, 487], [481, 638, 627], [481, 641, 627], [481, 643, 423], [481, 644, 529], [481, 648, 423], [481, 649, 627], [483, 519, 529], [483, 555, 529], [483, 644, 529], [484, 537, 460], [484, 545, 73], [484, 555, 73], [484, 561, 448], [484, 603, 448], [484, 610, 460], [485, 586, 479], [485, 635, 479], [486, 503, 449], [486, 537, 462], [486, 538, 117], [486, 539, 470], [486, 548, 470], [486, 552, 117], [486, 556, 470], [486, 595, 117], [486, 610, 462], [486, 649, 495], [487, 494, 627], [487, 519, 529], [487, 530, 627], [487, 540, 483], [487, 555, 529], [487, 574, 627], [487, 582, 627], [487, 592, 627], [487, 600, 627], [487, 601, 483], [487, 608, 483], [487, 612, 627], [487, 616, 483], [487, 621, 627], [487, 622, 627], [487, 625, 627], [487, 626, 627], [487, 628, 627], [487, 631, 627], [487, 633, 483], [487, 635, 627], [487, 638, 627], [487, 641, 627], [487, 644, 529], [487, 649, 627], [488, 494, 638], [488, 502, 511], [488, 507, 440], [488, 527, 487], [488, 528, 487], [488, 530, 638], [488, 536, 620], [488, 539, 99], [488, 542, 440], [488, 543, 440], [488, 545, 99], [488, 546, 440], [488, 548, 228], [488, 553, 511], [488, 555, 571], [488, 556, 228], [488, 559, 511], [488, 561, 571], [488, 569, 620], [488, 574, 638], [488, 586, 511], [488, 590, 620], [488, 592, 638], [488, 596, 99], [488, 597, 487], [488, 598, 487], [488, 600, 638], [488, 603, 571], [488, 604, 487], [488, 612, 638], [488, 617, 440], [488, 621, 638], [488, 622, 638], [488, 625, 638], [488, 626, 638], [488, 628, 638], [488, 629, 487], [488, 631, 638], [488, 635, 638], [488, 641, 638], [488, 642, 487], [488, 644, 157], [488, 649, 638], [488, 712, 571], [489, 494, 638], [489, 502, 511], [489, 527, 487], [489, 528, 487], [489, 530, 638], [489, 539, 99], [489, 545, 99], [489, 548, 99], [489, 553, 511], [489, 555, 571], [489, 556, 99], [489, 559, 511], [489, 561, 571], [489, 574, 638], [489, 586, 511], [489, 592, 638], [489, 596, 99], [489, 597, 487], [489, 598, 487], [489, 600, 638], [489, 603, 571], [489, 604, 487], [489, 612, 638], [489, 621, 638], [489, 622, 638], [489, 625, 638], [489, 626, 638], [489, 628, 638], [489, 629, 487], [489, 631, 638], [489, 635, 638], [489, 641, 638], [489, 642, 487], [489, 649, 638], [489, 712, 571], [490, 504, 567], [490, 561, 31], [490, 603, 31], [491, 503, 520], [491, 518, 520], [491, 519, 467], [491, 555, 467], [491, 593, 520], [491, 644, 467], [491, 683, 672], [491, 714, 467], [492, 494, 582], [492, 507, 440], [492, 530, 582], [492, 542, 440], [492, 543, 440], [492, 546, 440], [492, 574, 582], [492, 592, 582], [492, 600, 582], [492, 612, 582], [492, 617, 440], [492, 621, 582], [492, 622, 582], [492, 625, 582], [492, 626, 582], [492, 628, 582], [492, 631, 582], [492, 635, 582], [492, 641, 582], [492, 649, 495], [493, 537, 458], [493, 610, 458], [493, 649, 495], [494, 494, 440], [494, 496, 617], [494, 505, 531], [494, 507, 440], [494, 510, 638], [494, 511, 638], [494, 512, 438], [494, 514, 438], [494, 515, 531], [494, 516, 531], [494, 517, 531], [494, 527, 627], [494, 528, 627], [494, 540, 582], [494, 541, 617], [494, 542, 440], [494, 543, 440], [494, 544, 438], [494, 546, 440], [494, 547, 638], [494, 557, 438], [494, 558, 531], [494, 567, 638], [494, 575, 627], [494, 579, 638], [494, 580, 438], [494, 584, 582], [494, 585, 438], [494, 587, 617], [494, 588, 638], [494, 589, 638], [494, 591, 531], [494, 592, 582], [494, 597, 627], [494, 598, 627], [494, 601, 582], [494, 604, 627], [494, 607, 617], [494, 608, 582], [494, 616, 582], [494, 617, 440], [494, 620, 638], [494, 623, 531], [494, 626, 440], [494, 629, 627], [494, 632, 531], [494, 633, 582], [494, 637, 638], [494, 642, 627], [494, 643, 438], [495, 537, 458], [495, 610, 458], [496, 507, 617], [496, 537, 459], [496, 540, 483], [496, 542, 230], [496, 543, 230], [496, 546, 404], [496, 582, 483], [496, 601, 483], [496, 608, 483], [496, 610, 459], [496, 616, 483], [496, 626, 404], [496, 628, 483], [496, 631, 483], [496, 633, 483], [497, 537, 460], [497, 545, 73], [497, 555, 73], [497, 561, 448], [497, 603, 448], [497, 610, 460], [499, 586, 479], [499, 635, 479], [501, 586, 479], [501, 635, 479], [502, 510, 511], [502, 512, 413], [502, 514, 413], [502, 519, 15], [502, 539, 96], [502, 544, 413], [502, 545, 11], [502, 547, 511], [502, 548, 96], [502, 555, 15], [502, 556, 96], [502, 557, 413], [502, 561, 11], [502, 567, 511], [502, 579, 511], [502, 580, 413], [502, 585, 413], [502, 588, 511], [502, 589, 511], [502, 603, 11], [502, 620, 511], [502, 643, 413], [502, 644, 15], [503, 505, 518], [503, 515, 518], [503, 516, 518], [503, 517, 518], [503, 527, 193], [503, 530, 449], [503, 537, 460], [503, 538, 520], [503, 541, 193], [503, 545, 73], [503, 552, 520], [503, 555, 73], [503, 558, 518], [503, 561, 448], [503, 574, 449], [503, 577, 520], [503, 581, 520], [503, 591, 518], [503, 595, 520], [503, 598, 193], [503, 603, 448], [503, 604, 193], [503, 610, 460], [503, 612, 449], [503, 623, 518], [503, 628, 449], [503, 629, 193], [503, 636, 520], [503, 644, 593], [503, 712, 443], [504, 504, 567], [504, 560, 567], [504, 563, 567], [504, 600, 567], [504, 611, 567], [505, 530, 531], [505, 532, 531], [505, 539, 457], [505, 545, 426], [505, 548, 457], [505, 551, 531], [505, 553, 456], [505, 555, 426], [505, 556, 457], [505, 559, 456], [505, 561, 426], [505, 574, 531], [505, 582, 531], [505, 586, 456], [505, 592, 531], [505, 593, 518], [505, 594, 531], [505, 600, 531], [505, 603, 426], [505, 612, 531], [505, 618, 531], [505, 621, 531], [505, 622, 531], [505, 625, 531], [505, 626, 531], [505, 627, 531], [505, 628, 531], [505, 631, 531], [505, 635, 531], [505, 638, 531], [505, 641, 531], [505, 644, 244], [505, 649, 531], [505, 663, 322], [505, 712, 426], [506, 586, 479], [506, 635, 479], [507, 527, 617], [507, 528, 617], [507, 541, 617], [507, 587, 617], [507, 597, 617], [507, 598, 617], [507, 604, 617], [507, 607, 617], [507, 629, 617], [507, 642, 617], [508, 545, 409], [508, 555, 409], [508, 561, 409], [508, 603, 409], [508, 712, 409], [510, 527, 487], [510, 528, 487], [510, 530, 638], [510, 536, 620], [510, 539, 99], [510, 545, 99], [510, 548, 228], [510, 553, 511], [510, 555, 571], [510, 556, 228], [510, 559, 511], [510, 561, 571], [510, 569, 620], [510, 574, 638], [510, 586, 511], [510, 590, 620], [510, 592, 638], [510, 596, 99], [510, 597, 487], [510, 598, 487], [510, 600, 638], [510, 603, 571], [510, 604, 487], [510, 612, 638], [510, 621, 638], [510, 622, 638], [510, 625, 638], [510, 626, 638], [510, 628, 638], [510, 629, 487], [510, 631, 638], [510, 635, 638], [510, 641, 638], [510, 642, 487], [510, 649, 638], [510, 712, 571], [511, 527, 487], [511, 528, 487], [511, 530, 638], [511, 539, 99], [511, 545, 99], [511, 548, 99], [511, 555, 571], [511, 556, 99], [511, 561, 571], [511, 574, 638], [511, 592, 638], [511, 596, 99], [511, 597, 487], [511, 598, 487], [511, 600, 638], [511, 603, 571], [511, 604, 487], [511, 612, 638], [511, 621, 638], [511, 622, 638], [511, 625, 638], [511, 626, 638], [511, 628, 638], [511, 629, 487], [511, 631, 638], [511, 635, 638], [511, 641, 638], [511, 642, 487], [511, 649, 638], [511, 712, 571], [512, 527, 423], [512, 528, 423], [512, 542, 438], [512, 543, 438], [512, 545, 409], [512, 546, 438], [512, 553, 413], [512, 555, 409], [512, 559, 413], [512, 561, 409], [512, 568, 508], [512, 570, 508], [512, 573, 508], [512, 586, 413], [512, 597, 423], [512, 598, 423], [512, 603, 409], [512, 604, 423], [512, 626, 438], [512, 629, 423], [512, 635, 413], [512, 641, 413], [512, 642, 423], [512, 649, 413], [512, 712, 409], [513, 545, 409], [513, 555, 409], [513, 561, 409], [513, 568, 508], [513, 570, 508], [513, 573, 508], [513, 603, 409], [513, 649, 495], [513, 712, 409], [514, 527, 423], [514, 528, 423], [514, 530, 643], [514, 542, 438], [514, 543, 542], [514, 545, 409], [514, 546, 542], [514, 553, 413], [514, 555, 409], [514, 559, 413], [514, 561, 409], [514, 568, 508], [514, 570, 508], [514, 573, 508], [514, 574, 643], [514, 586, 413], [514, 597, 423], [514, 598, 423], [514, 603, 409], [514, 604, 423], [514, 626, 542], [514, 628, 643], [514, 629, 423], [514, 635, 413], [514, 641, 413], [514, 642, 423], [514, 649, 413], [514, 712, 409], [515, 530, 531], [515, 532, 531], [515, 539, 457], [515, 545, 426], [515, 548, 457], [515, 551, 531], [515, 553, 456], [515, 555, 426], [515, 556, 457], [515, 559, 456], [515, 561, 426], [515, 574, 531], [515, 582, 531], [515, 586, 456], [515, 592, 531], [515, 593, 518], [515, 594, 531], [515, 600, 531], [515, 603, 426], [515, 612, 531], [515, 618, 531], [515, 621, 531], [515, 622, 531], [515, 625, 531], [515, 626, 531], [515, 627, 531], [515, 628, 531], [515, 631, 531], [515, 635, 531], [515, 638, 531], [515, 641, 531], [515, 649, 531], [515, 712, 426], [516, 530, 531], [516, 532, 531], [516, 539, 457], [516, 545, 426], [516, 548, 457], [516, 551, 531], [516, 553, 456], [516, 555, 426], [516, 556, 457], [516, 559, 456], [516, 561, 426], [516, 574, 531], [516, 582, 531], [516, 586, 456], [516, 592, 531], [516, 593, 518], [516, 594, 531], [516, 600, 531], [516, 603, 426], [516, 612, 531], [516, 618, 531], [516, 621, 531], [516, 622, 531], [516, 625, 531], [516, 626, 531], [516, 627, 531], [516, 628, 531], [516, 631, 531], [516, 635, 531], [516, 638, 531], [516, 641, 531], [516, 644, 244], [516, 649, 531], [516, 712, 426], [517, 530, 531], [517, 532, 531], [517, 545, 426], [517, 551, 531], [517, 555, 426], [517, 561, 426], [517, 574, 531], [517, 582, 531], [517, 592, 531], [517, 593, 518], [517, 594, 531], [517, 600, 531], [517, 603, 426], [517, 612, 531], [517, 618, 531], [517, 621, 531], [517, 622, 531], [517, 625, 531], [517, 626, 531], [517, 627, 531], [517, 628, 531], [517, 631, 531], [517, 635, 531], [517, 638, 531], [517, 641, 531], [517, 649, 531], [517, 712, 426], [518, 538, 520], [518, 545, 73], [518, 552, 520], [518, 555, 73], [518, 561, 448], [518, 577, 520], [518, 581, 520], [518, 595, 520], [518, 603, 448], [518, 636, 520], [518, 712, 443], [519, 521, 467], [519, 522, 467], [519, 527, 529], [519, 528, 529], [519, 538, 467], [519, 545, 73], [519, 552, 467], [519, 553, 15], [519, 554, 15], [519, 555, 73], [519, 559, 15], [519, 561, 73], [519, 575, 529], [519, 577, 467], [519, 581, 467], [519, 586, 15], [519, 595, 467], [519, 597, 529], [519, 598, 529], [519, 603, 73], [519, 604, 529], [519, 621, 15], [519, 629, 529], [519, 635, 15], [519, 636, 467], [519, 641, 15], [519, 642, 529], [519, 649, 15], [520, 545, 443], [520, 555, 443], [520, 561, 443], [520, 603, 443], [520, 712, 443], [521, 555, 467], [521, 644, 467], [521, 714, 467], [522, 555, 467], [522, 644, 467], [522, 683, 672], [522, 714, 467], [524, 537, 460], [524, 545, 73], [524, 555, 73], [524, 561, 448], [524, 603, 448], [524, 610, 460], [525, 537, 462], [525, 610, 462], [527, 530, 627], [527, 537, 459], [527, 540, 483], [527, 542, 230], [527, 543, 230], [527, 544, 412], [527, 546, 404], [527, 547, 487], [527, 548, 9], [527, 553, 64], [527, 555, 529], [527, 557, 423], [527, 559, 64], [527, 567, 487], [527, 574, 627], [527, 579, 487], [527, 580, 412], [527, 582, 627], [527, 585, 412], [527, 586, 64], [527, 588, 487], [527, 589, 487], [527, 592, 627], [527, 600, 627], [527, 601, 483], [527, 608, 483], [527, 610, 459], [527, 612, 627], [527, 616, 483], [527, 620, 487], [527, 621, 627], [527, 622, 627], [527, 625, 627], [527, 626, 627], [527, 628, 627], [527, 631, 627], [527, 633, 483], [527, 635, 627], [527, 637, 487], [527, 638, 627], [527, 641, 627], [527, 643, 423], [527, 644, 529], [527, 648, 423], [527, 649, 627], [528, 530, 627], [528, 540, 483], [528, 542, 617], [528, 543, 617], [528, 544, 423], [528, 546, 617], [528, 547, 487], [528, 555, 529], [528, 557, 423], [528, 567, 487], [528, 574, 627], [528, 579, 487], [528, 580, 423], [528, 582, 627], [528, 585, 423], [528, 588, 487], [528, 589, 487], [528, 592, 627], [528, 600, 627], [528, 601, 483], [528, 608, 483], [528, 612, 627], [528, 616, 483], [528, 620, 487], [528, 621, 627], [528, 622, 627], [528, 625, 627], [528, 626, 627], [528, 628, 627], [528, 631, 627], [528, 633, 483], [528, 635, 627], [528, 637, 487], [528, 638, 627], [528, 641, 627], [528, 643, 423], [528, 644, 529], [528, 648, 423], [528, 649, 627], [530, 532, 551], [530, 537, 462], [530, 539, 470], [530, 540, 582], [530, 544, 643], [530, 546, 626], [530, 547, 638], [530, 548, 470], [530, 556, 470], [530, 558, 531], [530, 561, 10], [530, 567, 638], [530, 575, 627], [530, 579, 638], [530, 580, 643], [530, 584, 582], [530, 585, 643], [530, 588, 638], [530, 589, 638], [530, 591, 531], [530, 592, 582], [530, 597, 627], [530, 598, 627], [530, 601, 582], [530, 603, 10], [530, 604, 627], [530, 608, 582], [530, 610, 462], [530, 616, 582], [530, 620, 638], [530, 623, 531], [530, 629, 627], [530, 632, 531], [530, 633, 582], [530, 637, 638], [530, 642, 627], [532, 554, 551], [532, 558, 531], [532, 563, 551], [532, 574, 551], [532, 578, 551], [532, 591, 531], [532, 600, 551], [532, 618, 551], [532, 621, 551], [532, 623, 531], [532, 628, 551], [532, 632, 531], [532, 649, 551], [534, 561, 31], [534, 603, 31], [536, 537, 610], [536, 547, 620], [536, 579, 620], [536, 588, 620], [536, 589, 620], [537, 541, 459], [537, 545, 613], [537, 549, 460], [537, 550, 460], [537, 555, 613], [537, 561, 425], [537, 571, 613], [537, 574, 462], [537, 578, 462], [537, 583, 460], [537, 590, 610], [537, 598, 459], [537, 602, 460], [537, 603, 425], [537, 604, 459], [537, 605, 460], [537, 606, 460], [537, 612, 462], [537, 615, 460], [537, 619, 458], [537, 622, 458], [537, 628, 462], [537, 629, 459], [537, 631, 458], [537, 634, 460], [537, 642, 459], [537, 646, 460], [537, 706, 613], [537, 711, 613], [537, 712, 613], [538, 555, 467], [538, 593, 520], [538, 644, 272], [538, 714, 467], [539, 545, 39], [539, 547, 99], [539, 553, 96], [539, 555, 39], [539, 558, 457], [539, 559, 96], [539, 561, 97], [539, 567, 99], [539, 574, 470], [539, 579, 99], [539, 586, 30], [539, 588, 99], [539, 589, 99], [539, 591, 457], [539, 603, 97], [539, 612, 470], [539, 620, 99], [539, 628, 470], [539, 635, 30], [539, 637, 99], [539, 641, 96], [539, 649, 96], [539, 712, 39], [540, 541, 483], [540, 574, 582], [540, 575, 483], [540, 587, 483], [540, 592, 582], [540, 597, 483], [540, 598, 483], [540, 600, 582], [540, 604, 483], [540, 607, 483], [540, 612, 582], [540, 621, 582], [540, 622, 582], [540, 625, 582], [540, 626, 582], [540, 628, 582], [540, 629, 483], [540, 631, 582], [540, 635, 582], [540, 641, 582], [540, 642, 483], [540, 649, 495], [541, 542, 230], [541, 543, 230], [541, 546, 404], [541, 548, 9], [541, 582, 483], [541, 601, 483], [541, 608, 483], [541, 610, 459], [541, 616, 483], [541, 626, 404], [541, 628, 483], [541, 631, 483], [541, 633, 483], [542, 544, 438], [542, 557, 438], [542, 580, 438], [542, 585, 438], [542, 587, 230], [542, 597, 617], [542, 598, 230], [542, 604, 230], [542, 607, 230], [542, 629, 230], [542, 642, 230], [542, 643, 438], [543, 544, 542], [543, 557, 438], [543, 580, 542], [543, 585, 542], [543, 587, 230], [543, 597, 617], [543, 598, 230], [543, 604, 230], [543, 607, 230], [543, 629, 230], [543, 642, 230], [543, 643, 542], [543, 658, 438], [544, 545, 409], [544, 546, 542], [544, 553, 413], [544, 555, 409], [544, 559, 413], [544, 561, 409], [544, 568, 508], [544, 570, 508], [544, 573, 508], [544, 574, 643], [544, 586, 413], [544, 597, 423], [544, 598, 412], [544, 603, 409], [544, 604, 412], [544, 626, 542], [544, 628, 643], [544, 629, 412], [544, 635, 413], [544, 641, 413], [544, 642, 412], [544, 649, 413], [544, 712, 409], [545, 545, 39], [545, 547, 99], [545, 548, 39], [545, 549, 73], [545, 550, 73], [545, 553, 11], [545, 554, 11], [545, 555, 39], [545, 556, 39], [545, 557, 409], [545, 558, 426], [545, 559, 11], [545, 561, 39], [545, 567, 99], [545, 579, 99], [545, 580, 409], [545, 583, 73], [545, 585, 409], [545, 586, 11], [545, 588, 99], [545, 589, 99], [545, 591, 426], [545, 593, 73], [545, 594, 571], [545, 596, 39], [545, 599, 73], [545, 602, 73], [545, 603, 39], [545, 605, 73], [545, 606, 73], [545, 610, 613], [545, 615, 73], [545, 620, 99], [545, 621, 11], [545, 623, 426], [545, 624, 73], [545, 625, 73], [545, 632, 426], [545, 634, 73], [545, 635, 11], [545, 637, 99], [545, 638, 571], [545, 641, 11], [545, 643, 409], [545, 646, 73], [545, 647, 73], [545, 648, 409], [545, 649, 11], [545, 712, 39], [545, 719, 39], [546, 557, 438], [546, 574, 626], [546, 580, 542], [546, 585, 542], [546, 587, 404], [546, 592, 626], [546, 597, 617], [546, 598, 404], [546, 600, 626], [546, 604, 404], [546, 607, 404], [546, 612, 626], [546, 628, 626], [546, 629, 404], [546, 635, 626], [546, 642, 404], [546, 643, 542], [547, 548, 228], [547, 553, 511], [547, 555, 571], [547, 556, 228], [547, 559, 511], [547, 561, 571], [547, 569, 620], [547, 574, 638], [547, 586, 511], [547, 590, 620], [547, 592, 638], [547, 596, 99], [547, 597, 487], [547, 598, 487], [547, 600, 638], [547, 603, 571], [547, 604, 487], [547, 612, 638], [547, 621, 638], [547, 622, 638], [547, 625, 638], [547, 626, 638], [547, 628, 638], [547, 629, 487], [547, 631, 638], [547, 635, 638], [547, 641, 638], [547, 642, 487], [547, 644, 157], [547, 649, 638], [547, 712, 571], [548, 553, 96], [548, 555, 39], [548, 558, 457], [548, 559, 96], [548, 561, 97], [548, 567, 99], [548, 574, 470], [548, 579, 228], [548, 586, 30], [548, 588, 228], [548, 589, 228], [548, 591, 457], [548, 603, 97], [548, 612, 470], [548, 620, 99], [548, 628, 470], [548, 635, 30], [548, 637, 99], [548, 641, 96], [548, 644, 154], [548, 649, 96], [548, 712, 39], [549, 555, 73], [549, 561, 448], [549, 603, 448], [549, 610, 460], [550, 555, 73], [550, 561, 448], [550, 603, 448], [550, 610, 460], [551, 558, 531], [551, 591, 531], [551, 623, 531], [551, 632, 531], [552, 555, 467], [552, 593, 520], [552, 644, 272], [552, 714, 467], [553, 555, 15], [553, 556, 96], [553, 557, 413], [553, 558, 456], [553, 561, 502], [553, 567, 511], [553, 579, 511], [553, 580, 413], [553, 585, 413], [553, 588, 511], [553, 589, 511], [553, 591, 456], [553, 598, 64], [553, 603, 502], [553, 604, 64], [553, 620, 511], [553, 623, 456], [553, 629, 64], [553, 642, 64], [553, 643, 413], [553, 644, 15], [554, 555, 15], [554, 561, 11], [554, 603, 11], [554, 644, 15], [555, 556, 39], [555, 557, 409], [555, 558, 426], [555, 559, 15], [555, 567, 571], [555, 571, 82], [555, 575, 529], [555, 577, 467], [555, 579, 571], [555, 580, 409], [555, 581, 467], [555, 583, 73], [555, 585, 409], [555, 586, 15], [555, 588, 571], [555, 589, 571], [555, 591, 426], [555, 593, 73], [555, 594, 571], [555, 595, 467], [555, 596, 39], [555, 597, 529], [555, 598, 529], [555, 599, 73], [555, 602, 73], [555, 604, 529], [555, 605, 73], [555, 606, 73], [555, 610, 613], [555, 615, 73], [555, 620, 571], [555, 621, 15], [555, 623, 426], [555, 624, 73], [555, 625, 73], [555, 629, 529], [555, 632, 426], [555, 634, 73], [555, 635, 15], [555, 636, 467], [555, 637, 571], [555, 638, 571], [555, 641, 15], [555, 642, 529], [555, 643, 409], [555, 646, 73], [555, 647, 73], [555, 648, 409], [555, 649, 15], [555, 719, 39], [556, 558, 457], [556, 559, 96], [556, 561, 97], [556, 567, 99], [556, 574, 470], [556, 579, 228], [556, 586, 30], [556, 588, 228], [556, 589, 228], [556, 591, 457], [556, 603, 97], [556, 612, 470], [556, 620, 99], [556, 628, 470], [556, 635, 30], [556, 637, 99], [556, 641, 96], [556, 644, 215], [556, 649, 96], [556, 712, 39], [557, 559, 413], [557, 561, 409], [557, 568, 508], [557, 570, 508], [557, 573, 508], [557, 586, 413], [557, 597, 423], [557, 598, 423], [557, 603, 409], [557, 604, 423], [557, 626, 438], [557, 629, 423], [557, 635, 413], [557, 641, 413], [557, 642, 423], [557, 649, 413], [557, 712, 409], [558, 559, 456], [558, 561, 426], [558, 574, 531], [558, 578, 401], [558, 582, 531], [558, 586, 456], [558, 592, 531], [558, 593, 518], [558, 594, 531], [558, 600, 531], [558, 603, 426], [558, 612, 531], [558, 618, 531], [558, 621, 531], [558, 622, 531], [558, 625, 531], [558, 626, 531], [558, 627, 531], [558, 628, 531], [558, 631, 531], [558, 635, 531], [558, 638, 531], [558, 641, 531], [558, 644, 244], [558, 649, 531], [558, 712, 426], [559, 561, 502], [559, 567, 511], [559, 579, 511], [559, 580, 413], [559, 585, 413], [559, 588, 511], [559, 589, 511], [559, 591, 456], [559, 598, 64], [559, 603, 502], [559, 604, 64], [559, 620, 511], [559, 623, 456], [559, 629, 64], [559, 642, 64], [559, 643, 413], [559, 644, 15], [561, 561, 31], [561, 563, 10], [561, 567, 571], [561, 574, 10], [561, 578, 10], [561, 579, 571], [561, 580, 409], [561, 583, 448], [561, 585, 409], [561, 586, 502], [561, 588, 571], [561, 589, 571], [561, 591, 426], [561, 593, 448], [561, 594, 571], [561, 596, 545], [561, 599, 448], [561, 600, 10], [561, 602, 448], [561, 603, 31], [561, 604, 31], [561, 605, 448], [561, 606, 448], [561, 610, 425], [561, 611, 31], [561, 615, 448], [561, 620, 571], [561, 621, 11], [561, 623, 426], [561, 624, 73], [561, 625, 73], [561, 628, 10], [561, 632, 426], [561, 634, 448], [561, 635, 502], [561, 637, 571], [561, 638, 571], [561, 641, 11], [561, 643, 409], [561, 646, 448], [561, 647, 448], [561, 648, 409], [561, 649, 11], [561, 719, 39], [562, 586, 479], [562, 635, 479], [563, 603, 10], [567, 574, 638], [567, 586, 511], [567, 592, 638], [567, 596, 99], [567, 597, 487], [567, 598, 487], [567, 600, 638], [567, 603, 571], [567, 604, 487], [567, 612, 638], [567, 621, 638], [567, 622, 638], [567, 625, 638], [567, 626, 638], [567, 628, 638], [567, 629, 487], [567, 631, 638], [567, 635, 638], [567, 641, 638], [567, 642, 487], [567, 649, 638], [567, 712, 571], [568, 580, 508], [568, 585, 508], [568, 643, 508], [568, 648, 508], [569, 579, 620], [569, 588, 620], [569, 589, 620], [570, 580, 508], [570, 585, 508], [570, 643, 508], [570, 648, 508], [571, 610, 613], [573, 580, 508], [573, 585, 508], [573, 643, 508], [573, 648, 508], [574, 575, 627], [574, 579, 638], [574, 580, 643], [574, 584, 582], [574, 585, 643], [574, 588, 638], [574, 589, 638], [574, 591, 531], [574, 592, 582], [574, 597, 627], [574, 598, 627], [574, 601, 582], [574, 603, 10], [574, 604, 627], [574, 608, 582], [574, 610, 462], [574, 616, 582], [574, 620, 638], [574, 623, 531], [574, 629, 627], [574, 632, 531], [574, 633, 582], [574, 637, 638], [574, 642, 627], [575, 582, 627], [575, 592, 627], [575, 600, 627], [575, 601, 483], [575, 608, 483], [575, 612, 627], [575, 616, 483], [575, 621, 627], [575, 622, 627], [575, 625, 627], [575, 626, 627], [575, 628, 627], [575, 631, 627], [575, 633, 483], [575, 635, 627], [575, 638, 627], [575, 641, 627], [575, 644, 529], [575, 649, 627], [577, 593, 520], [577, 644, 467], [577, 714, 467], [578, 591, 401], [578, 603, 10], [578, 610, 462], [579, 586, 511], [579, 590, 620], [579, 592, 638], [579, 596, 99], [579, 597, 487], [579, 598, 487], [579, 600, 638], [579, 603, 571], [579, 604, 487], [579, 612, 638], [579, 621, 638], [579, 622, 638], [579, 625, 638], [579, 626, 638], [579, 628, 638], [579, 629, 487], [579, 631, 638], [579, 635, 638], [579, 641, 638], [579, 642, 487], [579, 649, 638], [579, 712, 571], [580, 586, 413], [580, 597, 423], [580, 598, 412], [580, 603, 409], [580, 604, 412], [580, 626, 542], [580, 628, 643], [580, 629, 412], [580, 635, 413], [580, 641, 413], [580, 642, 412], [580, 649, 413], [580, 712, 409], [581, 593, 520], [581, 644, 467], [581, 683, 672], [581, 714, 467], [582, 587, 483], [582, 591, 531], [582, 597, 627], [582, 598, 627], [582, 604, 627], [582, 607, 483], [582, 623, 531], [582, 629, 627], [582, 632, 531], [582, 642, 627], [583, 603, 448], [583, 610, 460], [584, 592, 582], [584, 600, 582], [584, 612, 582], [584, 621, 582], [584, 622, 582], [584, 625, 582], [584, 626, 582], [584, 628, 582], [584, 631, 582], [584, 635, 582], [584, 641, 582], [584, 649, 495], [585, 586, 413], [585, 597, 423], [585, 598, 412], [585, 603, 409], [585, 604, 412], [585, 626, 542], [585, 628, 643], [585, 629, 412], [585, 635, 413], [585, 641, 413], [585, 642, 412], [585, 649, 413], [585, 712, 409], [586, 588, 511], [586, 589, 511], [586, 591, 456], [586, 598, 64], [586, 603, 294], [586, 604, 64], [586, 609, 479], [586, 620, 511], [586, 623, 456], [586, 629, 64], [586, 642, 64], [586, 643, 413], [586, 644, 133], [587, 601, 483], [587, 608, 483], [587, 616, 483], [587, 626, 404], [587, 628, 483], [587, 631, 483], [587, 633, 483], [588, 590, 620], [588, 592, 638], [588, 596, 99], [588, 597, 487], [588, 598, 487], [588, 600, 638], [588, 603, 571], [588, 604, 487], [588, 612, 638], [588, 621, 638], [588, 622, 638], [588, 625, 638], [588, 626, 638], [588, 628, 638], [588, 629, 487], [588, 631, 638], [588, 635, 638], [588, 641, 638], [588, 642, 487], [588, 649, 638], [588, 712, 571], [589, 590, 620], [589, 592, 638], [589, 596, 99], [589, 597, 487], [589, 598, 487], [589, 600, 638], [589, 603, 571], [589, 604, 487], [589, 612, 638], [589, 621, 638], [589, 622, 638], [589, 625, 638], [589, 626, 638], [589, 628, 638], [589, 629, 487], [589, 631, 638], [589, 635, 638], [589, 641, 638], [589, 642, 487], [589, 644, 157], [589, 649, 638], [589, 712, 571], [591, 592, 531], [591, 593, 518], [591, 594, 531], [591, 600, 531], [591, 603, 426], [591, 612, 531], [591, 618, 531], [591, 621, 531], [591, 622, 531], [591, 625, 531], [591, 626, 531], [591, 627, 531], [591, 628, 531], [591, 631, 531], [591, 635, 531], [591, 638, 531], [591, 641, 531], [591, 644, 244], [591, 649, 531], [591, 712, 426], [592, 592, 582], [592, 597, 627], [592, 598, 627], [592, 600, 582], [592, 601, 582], [592, 604, 627], [592, 608, 582], [592, 612, 582], [592, 616, 582], [592, 620, 638], [592, 621, 582], [592, 622, 582], [592, 623, 531], [592, 625, 582], [592, 626, 582], [592, 628, 582], [592, 629, 627], [592, 631, 582], [592, 632, 531], [592, 633, 582], [592, 635, 582], [592, 637, 638], [592, 641, 582], [592, 642, 627], [592, 649, 495], [593, 595, 520], [593, 603, 448], [593, 623, 518], [593, 636, 520], [593, 712, 443], [594, 603, 571], [594, 623, 531], [594, 632, 531], [594, 712, 571], [595, 644, 467], [595, 714, 467], [596, 603, 545], [596, 620, 99], [596, 637, 99], [596, 712, 39], [597, 600, 627], [597, 601, 483], [597, 608, 483], [597, 612, 627], [597, 616, 483], [597, 620, 487], [597, 621, 627], [597, 622, 627], [597, 625, 627], [597, 626, 627], [597, 628, 627], [597, 631, 627], [597, 633, 483], [597, 635, 627], [597, 637, 487], [597, 638, 627], [597, 641, 627], [597, 643, 423], [597, 644, 529], [597, 648, 423], [597, 649, 627], [598, 600, 627], [598, 601, 483], [598, 608, 483], [598, 610, 459], [598, 612, 627], [598, 616, 483], [598, 620, 487], [598, 621, 627], [598, 622, 627], [598, 625, 627], [598, 626, 627], [598, 628, 627], [598, 631, 627], [598, 633, 483], [598, 635, 627], [598, 637, 487], [598, 638, 627], [598, 641, 627], [598, 643, 423], [598, 644, 529], [598, 648, 423], [598, 649, 627], [599, 603, 448], [600, 601, 582], [600, 603, 10], [600, 604, 627], [600, 608, 582], [600, 616, 582], [600, 620, 638], [600, 623, 531], [600, 629, 627], [600, 632, 531], [600, 633, 582], [600, 637, 638], [600, 642, 627], [601, 604, 483], [601, 607, 483], [601, 612, 582], [601, 621, 582], [601, 622, 582], [601, 625, 582], [601, 626, 582], [601, 628, 582], [601, 629, 483], [601, 631, 582], [601, 635, 582], [601, 641, 582], [601, 642, 483], [601, 649, 495], [602, 603, 448], [602, 610, 460], [603, 604, 31], [603, 605, 448], [603, 606, 448], [603, 610, 425], [603, 611, 31], [603, 615, 448], [603, 620, 571], [603, 621, 11], [603, 623, 426], [603, 624, 73], [603, 625, 73], [603, 628, 10], [603, 632, 426], [603, 634, 448], [603, 635, 294], [603, 637, 571], [603, 638, 571], [603, 641, 11], [603, 643, 409], [603, 646, 448], [603, 647, 448], [603, 648, 409], [603, 649, 11], [603, 719, 39], [604, 608, 483], [604, 610, 459], [604, 612, 627], [604, 616, 483], [604, 620, 487], [604, 621, 627], [604, 622, 627], [604, 625, 627], [604, 626, 627], [604, 628, 627], [604, 631, 627], [604, 633, 483], [604, 635, 627], [604, 637, 487], [604, 638, 627], [604, 641, 627], [604, 643, 423], [604, 644, 529], [604, 648, 423], [604, 649, 627], [605, 610, 460], [606, 610, 460], [607, 608, 483], [607, 616, 483], [607, 626, 404], [607, 628, 483], [607, 631, 483], [607, 633, 483], [608, 612, 582], [608, 621, 582], [608, 622, 582], [608, 625, 582], [608, 626, 582], [608, 628, 582], [608, 629, 483], [608, 631, 582], [608, 635, 582], [608, 641, 582], [608, 642, 483], [608, 649, 495], [609, 635, 479], [610, 612, 462], [610, 615, 460], [610, 619, 458], [610, 622, 458], [610, 628, 462], [610, 629, 459], [610, 631, 458], [610, 634, 460], [610, 642, 459], [610, 646, 460], [610, 706, 613], [610, 711, 613], [610, 712, 613], [612, 616, 582], [612, 620, 638], [612, 623, 531], [612, 629, 627], [612, 632, 531], [612, 633, 582], [612, 637, 638], [612, 642, 627], [612, 649, 495], [616, 621, 582], [616, 622, 582], [616, 625, 582], [616, 626, 582], [616, 628, 582], [616, 629, 483], [616, 631, 582], [616, 635, 582], [616, 641, 582], [616, 642, 483], [616, 649, 495], [618, 623, 531], [618, 632, 531], [620, 621, 638], [620, 622, 638], [620, 625, 638], [620, 626, 638], [620, 628, 638], [620, 629, 487], [620, 631, 638], [620, 635, 638], [620, 641, 638], [620, 642, 487], [620, 649, 638], [620, 712, 571], [621, 623, 531], [621, 629, 627], [621, 632, 531], [621, 633, 582], [621, 637, 638], [621, 642, 627], [621, 644, 15], [622, 623, 531], [622, 629, 627], [622, 632, 531], [622, 633, 582], [622, 637, 638], [622, 642, 627], [622, 649, 495], [623, 625, 531], [623, 626, 531], [623, 627, 531], [623, 628, 531], [623, 631, 531], [623, 635, 531], [623, 638, 531], [623, 641, 531], [623, 649, 531], [623, 712, 426], [625, 629, 627], [625, 632, 531], [625, 633, 582], [625, 637, 638], [625, 642, 627], [626, 629, 627], [626, 632, 531], [626, 633, 582], [626, 637, 638], [626, 642, 627], [626, 643, 542], [627, 632, 531], [628, 629, 627], [628, 632, 531], [628, 633, 582], [628, 637, 638], [628, 642, 627], [629, 631, 627], [629, 633, 483], [629, 635, 627], [629, 637, 487], [629, 638, 627], [629, 641, 627], [629, 643, 423], [629, 644, 529], [629, 648, 423], [629, 649, 627], [631, 632, 531], [631, 633, 582], [631, 637, 638], [631, 642, 627], [632, 635, 531], [632, 638, 531], [632, 641, 531], [632, 649, 531], [632, 712, 426], [633, 635, 582], [633, 641, 582], [633, 642, 483], [633, 649, 495], [635, 637, 638], [635, 642, 627], [635, 643, 413], [635, 644, 133], [636, 644, 467], [636, 683, 672], [636, 714, 467], [637, 641, 638], [637, 642, 487], [637, 649, 638], [637, 712, 571], [638, 642, 627], [638, 712, 571], [641, 642, 627], [641, 643, 413], [641, 644, 15], [642, 643, 423], [642, 644, 529], [642, 648, 423], [642, 649, 627], [643, 649, 413], [643, 712, 409], [644, 649, 15], [648, 712, 409], [651, 656, 679], [652, 658, 667], [652, 662, 681], [655, 657, 689], [657, 690, 689], [658, 658, 665], [658, 660, 695], [658, 681, 325], [659, 659, 341], [665, 695, 678], [686, 689, 690], [687, 688, 663], [712, 719, 39]];

// src/data/equips.json
var equips_default = { "301": [12, 15, 26, 27, 29, 33, 38, 41, 43, 64, 66, 78, 92, 93, 100, 110, 118, 120, 131, 133, 138, 147, 151, 156, 160, 161, 165, 166, 172, 185, 196, 199, 212, 224, 231, 235, 250, 252, 256, 262, 265, 266, 286, 290, 291, 293, 299, 352, 354, 362, 389, 399, 434, 456, 479, 502, 511, 553, 572, 601, 609, 701, 704], "302": [12, 14, 22, 23, 25, 30, 38, 66, 68, 107, 119, 124, 127, 182, 195, 214, 219, 225, 226, 234, 236, 239, 241, 246, 256, 267, 269, 281, 293, 294, 297, 355, 356, 359, 360, 364, 369, 374, 376, 378, 405, 406, 416, 469, 523, 554, 559, 585, 586, 618, 621, 635, 641, 649, 702, 707, 715, 716, 720, 722], "303": [3, 5, 6, 9, 10, 12, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 30, 31, 34, 35, 38, 40, 42, 45, 48, 58, 65, 66, 75, 76, 81, 83, 84, 85, 86, 87, 88, 95, 96, 97, 98, 99, 101, 102, 103, 104, 105, 107, 108, 111, 112, 113, 115, 116, 119, 123, 124, 127, 132, 135, 136, 137, 139, 141, 142, 143, 146, 148, 149, 150, 152, 153, 154, 155, 158, 162, 164, 167, 168, 169, 171, 173, 174, 175, 176, 178, 179, 181, 182, 185, 187, 188, 190, 194, 195, 197, 201, 202, 203, 204, 205, 206, 209, 210, 212, 213, 214, 215, 218, 219, 220, 221, 222, 223, 224, 225, 226, 228, 231, 232, 233, 234, 236, 239, 240, 241, 242, 245, 246, 248, 253, 254, 256, 258, 259, 261, 267, 268, 269, 271, 277, 279, 281, 283, 284, 285, 286, 287, 288, 291, 293, 294, 295, 297, 298, 351, 355, 359, 360, 362, 364, 365, 367, 368, 369, 370, 371, 372, 373, 374, 376, 377, 378, 379, 382, 384, 385, 386, 388, 390, 391, 392, 400, 401, 402, 405, 407, 408, 410, 412, 414, 415, 417, 418, 420, 421, 422, 434, 435, 437, 438, 441, 447, 448, 450, 451, 454, 455, 457, 460, 462, 470, 471, 472, 475, 482, 487, 490, 496, 498, 500, 501, 504, 506, 507, 512, 514, 517, 521, 523, 526, 527, 529, 530, 531, 534, 539, 545, 546, 548, 551, 553, 554, 555, 556, 559, 560, 561, 563, 564, 565, 567, 569, 571, 574, 578, 579, 581, 584, 586, 591, 594, 595, 596, 597, 599, 600, 604, 611, 613, 614, 618, 621, 623, 632, 635, 641, 642, 643, 644, 646, 650, 702, 703, 707, 709, 712, 715, 716, 719, 720, 722], "304": [3, 5, 6, 12, 14, 22, 23, 24, 25, 26, 27, 29, 30, 64, 66, 68, 76, 77, 78, 86, 88, 91, 92, 96, 107, 119, 127, 149, 152, 169, 171, 178, 182, 185, 187, 188, 194, 195, 202, 206, 219, 224, 226, 231, 246, 263, 271, 281, 286, 287, 295, 351, 356, 359, 381, 382, 388, 401, 406, 408, 419, 453, 454, 455, 471, 480, 501, 523, 526, 541, 546, 554, 557, 569, 580, 596, 611, 618, 627, 645, 649, 703], "305": [3, 4, 5, 6, 12, 13, 28, 39, 45, 46, 49, 50, 51, 52, 53, 54, 55, 56, 57, 65, 67, 68, 72, 74, 76, 77, 79, 80, 81, 85, 87, 88, 89, 91, 92, 94, 97, 105, 112, 113, 116, 121, 125, 139, 141, 155, 159, 171, 175, 177, 181, 183, 193, 197, 202, 204, 209, 221, 222, 226, 232, 241, 243, 245, 255, 275, 278, 286, 292, 296, 297, 300, 353, 355, 357, 360, 367, 368, 369, 370, 375, 377, 381, 382, 383, 386, 388, 390, 392, 394, 397, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422, 423, 424, 427, 438, 441, 476, 477, 478, 479, 480, 485, 499, 501, 506, 508, 512, 513, 514, 533, 534, 535, 544, 555, 557, 561, 562, 571, 576, 580, 585, 603, 609, 614, 639, 640, 643, 645, 648, 712, 717], "306": [49, 50, 51, 52, 53, 54, 55, 56, 57, 67, 72, 116, 141, 209, 221, 275, 278, 285, 355, 367, 368, 369, 371, 372, 373, 374, 375, 376, 377, 378, 381, 382, 384, 388, 389, 391, 392, 397, 401, 405, 407, 408, 420, 421, 422, 453, 454, 455, 456, 461, 469, 473, 474, 476, 477, 478, 479, 480, 481, 485, 495, 496, 499, 500, 501, 502, 503, 505, 506, 508, 511, 512, 513, 523, 533, 534, 535, 554, 557, 559, 560, 561, 562, 568, 569, 576, 586, 593, 594, 596, 602, 609, 610, 611, 614, 619, 630, 632, 634, 639, 640, 643, 645, 647, 648, 650, 703, 704, 707, 708, 715, 716, 717, 719], "307": [2, 41, 44, 45, 90, 109, 125, 126, 128, 129, 130, 147, 170, 183, 184, 192, 198, 208, 216, 229, 243, 249, 252, 253, 260, 273, 274, 276, 282, 299, 361, 363, 395, 396, 428, 429, 430, 431, 432, 433, 434, 435, 486, 492, 494, 525, 530, 531, 532, 540, 547, 551, 572, 574, 582, 592, 600, 601, 603, 608, 612, 616, 618, 619, 621, 622, 625, 626, 627, 628, 631, 633, 635, 638, 641, 649, 701, 708, 722], "308": [3, 4, 5, 6, 7, 9, 10, 11, 14, 22, 23, 24, 27, 29, 30, 31, 32, 36, 39, 46, 47, 48, 49, 51, 52, 59, 60, 61, 64, 65, 68, 73, 76, 77, 79, 80, 81, 85, 86, 87, 91, 94, 95, 97, 98, 99, 105, 113, 121, 123, 126, 132, 138, 141, 143, 150, 151, 153, 158, 159, 163, 167, 168, 169, 179, 182, 187, 188, 189, 193, 197, 200, 201, 202, 206, 211, 212, 218, 222, 223, 226, 228, 230, 246, 248, 252, 255, 257, 258, 265, 282, 285, 287, 298, 300, 351, 353, 354, 356, 357, 360, 367, 375, 377, 378, 381, 382, 384, 385, 386, 391, 392, 393, 397, 398, 400, 403, 404, 409, 412, 414, 417, 420, 423, 424, 425, 426, 427, 434, 435, 436, 438, 439, 440, 441, 442, 444, 446, 447, 448, 449, 457, 459, 460, 463, 474, 477, 478, 480, 481, 482, 483, 487, 490, 495, 496, 497, 498, 499, 501, 503, 506, 507, 508, 516, 517, 523, 524, 526, 527, 528, 529, 533, 535, 537, 539, 541, 542, 543, 545, 546, 548, 550, 552, 554, 556, 560, 561, 564, 566, 567, 568, 569, 570, 571, 573, 575, 576, 579, 585, 587, 591, 593, 597, 598, 604, 606, 607, 609, 610, 613, 617, 622, 624, 627, 629, 642, 644, 646, 702, 703, 707, 712, 714, 717, 718], "309": [89, 177, 193, 292, 443, 449, 450, 459, 460, 497, 503, 518, 520, 593, 647, 710], "310": [8, 75, 98, 123, 157, 158, 180, 216, 228, 235, 238, 273, 274, 487, 488, 489, 504, 510, 511, 547, 553, 567, 579, 588, 589, 594, 620, 637, 638, 702], "311": [12, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 34, 35, 36, 40, 42, 84, 85, 95, 98, 99, 101, 102, 103, 104, 108, 111, 112, 115, 132, 140, 142, 143, 145, 148, 149, 153, 154, 164, 166, 167, 169, 173, 175, 176, 179, 181, 182, 190, 211, 213, 219, 220, 224, 231, 233, 236, 253, 259, 261, 268, 269, 271, 277, 283, 284, 351, 365, 371, 372, 373, 374, 379, 385, 387, 431, 434, 435, 444, 446, 453, 457, 462, 470, 471, 495, 498, 500, 510, 515, 526, 530, 531, 551, 553, 554, 556, 558, 559, 560, 574, 578, 591, 594, 595, 596, 600, 621, 628, 635, 641, 642, 643, 647, 649, 707, 709, 715, 720, 722], "312": [2, 62, 63, 90, 109, 111, 122, 126, 128, 130, 134, 170, 175, 189, 192, 198, 208, 216, 229, 253, 260, 264, 276, 395, 396, 428, 429, 430, 431, 432, 433, 434, 435, 492, 494, 530, 531, 532, 540, 572, 574, 582, 584, 592, 594, 600, 601, 608, 612, 616, 618, 622, 625, 626, 627, 628, 631, 633, 635, 638, 641, 649, 701, 708], "313": [4, 7, 26, 27, 28, 29, 32, 39, 45, 47, 52, 89, 92, 110, 177, 212, 248, 265, 282, 290, 294, 357, 383, 403, 407, 409, 423, 425, 426, 436, 442, 443, 456, 459, 468, 477, 479, 485, 511, 528, 533, 535, 537, 542, 546, 552, 559, 562, 575, 599, 613, 627, 629, 634, 635, 636, 702, 704, 717], "314": [5, 6, 10, 12, 14, 22, 25, 56, 57, 59, 67, 68, 79, 81, 85, 86, 87, 93, 103, 113, 123, 143, 151, 164, 173, 175, 178, 181, 202, 204, 219, 220, 226, 231, 236, 239, 245, 267, 355, 360, 382, 385, 386, 388, 391, 392, 397, 398, 400, 401, 408, 411, 413, 417, 418, 420, 444, 448, 457, 460, 471, 474, 482, 490, 497, 500, 501, 506, 514, 516, 521, 526, 527, 534, 545, 554, 560, 561, 571, 585, 597, 604, 610, 611, 621, 642, 644, 707, 708, 716, 719, 720], "315": [1, 4, 7, 10, 11, 31, 32, 37, 39, 46, 47, 51, 68, 69, 73, 76, 77, 79, 80, 81, 82, 87, 94, 97, 105, 122, 138, 168, 188, 200, 217, 222, 223, 294, 296, 298, 300, 353, 357, 358, 360, 380, 382, 383, 386, 409, 424, 425, 426, 427, 442, 443, 447, 448, 472, 497, 500, 502, 508, 509, 545, 552, 555, 561, 566, 568, 570, 571, 573, 603, 613, 705, 706, 711, 712, 713], "316": [2, 3, 6, 12, 25, 34, 45, 62, 63, 90, 91, 106, 109, 114, 120, 128, 129, 132, 135, 137, 139, 141, 142, 143, 144, 169, 170, 180, 185, 187, 188, 192, 195, 206, 208, 211, 212, 216, 224, 233, 234, 237, 239, 243, 249, 250, 251, 252, 253, 254, 260, 266, 274, 280, 281, 287, 292, 299, 351, 352, 359, 363, 376, 395, 428, 429, 430, 431, 432, 433, 434, 435, 461, 492, 494, 504, 517, 524, 530, 531, 532, 551, 572, 574, 582, 589, 592, 594, 600, 606, 612, 618, 621, 622, 625, 626, 627, 628, 631, 635, 638, 641, 649, 701, 708], "317": [2, 62, 63, 90, 106, 109, 128, 129, 170, 180, 192, 216, 234, 239, 243, 249, 251, 253, 260, 266, 280, 299, 395, 428, 429, 430, 431, 432, 433, 434, 435, 494, 530, 531, 532, 551, 572, 574, 582, 592, 594, 600, 612, 618, 621, 622, 625, 626, 627, 628, 631, 635, 638, 641, 649, 701, 708], "318": [62], "319": [6, 9, 14, 23, 26, 27, 29, 46, 47, 48, 58, 61, 62, 63, 64, 65, 86, 91, 92, 113, 121, 159, 163, 164, 187, 188, 189, 193, 197, 198, 199, 201, 202, 207, 212, 219, 230, 246, 248, 250, 252, 255, 257, 258, 264, 282, 287, 292, 295, 300, 354, 356, 382, 384, 396, 401, 403, 404, 412, 414, 424, 464, 465, 466, 467, 468, 481, 483, 487, 491, 496, 503, 521, 522, 526, 527, 528, 529, 538, 541, 548, 563, 575, 578, 581, 587, 595, 597, 598, 602, 604, 607, 611, 617, 627, 703, 714], "321": [2, 3, 5, 9, 22, 24, 30, 40, 42, 48, 62, 63, 90, 95, 96, 98, 99, 106, 109, 123, 128, 129, 141, 150, 155, 158, 164, 170, 180, 182, 187, 188, 192, 195, 197, 198, 201, 206, 207, 211, 212, 216, 221, 234, 237, 239, 243, 249, 251, 252, 253, 260, 266, 274, 280, 299, 352, 354, 356, 360, 363, 377, 378, 382, 385, 386, 391, 392, 395, 397, 401, 412, 414, 417, 428, 429, 430, 431, 432, 433, 434, 435, 447, 448, 450, 457, 460, 471, 474, 483, 494, 495, 496, 521, 523, 530, 531, 532, 539, 545, 546, 551, 553, 554, 563, 567, 569, 572, 574, 578, 579, 582, 585, 592, 594, 597, 600, 612, 614, 618, 621, 622, 625, 626, 627, 628, 631, 635, 638, 641, 642, 649, 701, 702, 703, 707, 708, 709, 715, 716, 722], "322": [5, 9, 22, 24, 30, 36, 39, 46, 96, 97, 98, 99, 102, 103, 104, 108, 112, 119, 122, 132, 135, 137, 139, 140, 141, 146, 153, 154, 167, 173, 179, 197, 203, 215, 228, 241, 254, 261, 268, 269, 271, 277, 351, 359, 365, 368, 369, 377, 379, 391, 392, 398, 400, 401, 444, 457, 470, 472, 482, 498, 521, 526, 539, 545, 548, 556, 564, 579, 586, 591, 594, 595, 596, 650, 707, 709, 715, 719], "323": [2, 16, 33, 41, 42, 44, 45, 62, 63, 90, 106, 109, 114, 117, 120, 122, 126, 128, 129, 130, 134, 142, 143, 144, 145, 165, 170, 174, 183, 184, 192, 198, 208, 213, 216, 235, 243, 260, 264, 265, 270, 273, 274, 276, 280, 282, 292, 299, 363, 389, 395, 396, 428, 429, 430, 432, 433, 439, 443, 458, 492, 493, 494, 502, 525, 532, 540, 572, 575, 577, 582, 583, 584, 592, 601, 603, 608, 612, 616, 619, 622, 625, 626, 631, 633, 637, 638, 703, 708, 720, 722], "324": [8, 9, 15, 28, 40, 45, 58, 70, 71, 73, 74, 75, 83, 97, 99, 101, 102, 103, 104, 106, 108, 119, 122, 123, 130, 133, 134, 135, 137, 142, 146, 147, 150, 152, 157, 162, 167, 168, 171, 173, 174, 176, 184, 191, 205, 210, 211, 214, 215, 225, 227, 228, 229, 237, 238, 240, 242, 244, 257, 258, 261, 263, 264, 273, 275, 276, 277, 279, 283, 289, 291, 351, 354, 355, 362, 365, 366, 367, 369, 371, 374, 379, 387, 389, 400, 402, 411, 425, 426, 428, 429, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 470, 486, 505, 515, 516, 517, 518, 529, 531, 537, 558, 591, 610, 613, 623, 629, 630, 632, 644], "325": [12, 13, 89, 124, 160, 161, 204, 224, 232, 275, 283, 286, 289, 297, 355, 370, 385, 388, 390, 392, 394, 402, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422, 423, 438, 441, 455, 472, 490, 508, 512, 513, 514, 537, 542, 544, 557, 580, 585, 639, 643, 645, 648, 718, 719], "326": [8, 11, 13, 15, 31, 32, 46, 47, 49, 50, 51, 52, 53, 54, 55, 56, 57, 59, 67, 68, 76, 77, 79, 80, 81, 87, 101, 105, 116, 124, 142, 150, 151, 152, 154, 157, 159, 171, 176, 188, 195, 202, 204, 206, 209, 210, 216, 218, 227, 242, 244, 263, 264, 272, 275, 277, 278, 285, 286, 289, 291, 297, 351, 354, 355, 357, 367, 375, 381, 390, 397, 400, 407, 409, 417, 467, 469, 473, 475, 476, 477, 478, 479, 480, 482, 485, 499, 501, 506, 509, 519, 533, 534, 535, 536, 555, 562, 566, 568, 569, 570, 573, 576, 590, 609, 614, 630, 640, 644, 714, 717], "327": [4, 5, 6, 7, 10, 13, 24, 31, 39, 44, 52, 53, 57, 62, 63, 67, 83, 84, 86, 87, 101, 106, 111, 112, 113, 117, 125, 128, 138, 144, 154, 155, 163, 168, 181, 183, 186, 189, 198, 200, 202, 203, 204, 207, 208, 209, 210, 215, 216, 222, 229, 252, 253, 254, 260, 264, 268, 269, 272, 276, 279, 294, 296, 298, 300, 353, 361, 363, 372, 374, 379, 383, 386, 395, 396, 402, 409, 411, 412, 415, 424, 425, 427, 442, 457, 464, 465, 466, 467, 468, 470, 471, 472, 475, 478, 480, 483, 491, 492, 493, 498, 500, 506, 507, 520, 521, 522, 526, 538, 540, 541, 545, 552, 555, 563, 577, 581, 582, 595, 598, 601, 603, 604, 608, 609, 616, 622, 627, 628, 631, 633, 636, 643, 650, 709, 712, 714, 720], "328": [45, 60, 70, 71, 73, 76, 89, 131, 135, 140, 141, 150, 152, 171, 177, 193, 194, 195, 196, 199, 205, 206, 211, 213, 223, 227, 230, 243, 247, 249, 251, 258, 265, 270, 289, 292, 353, 361, 373, 374, 381, 393, 398, 400, 404, 430, 431, 432, 435, 436, 437, 438, 439, 440, 441, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452, 460, 461, 463, 469, 474, 475, 484, 494, 497, 498, 503, 504, 507, 518, 519, 520, 524, 536, 539, 542, 543, 546, 549, 550, 565, 566, 569, 583, 590, 593, 599, 602, 605, 606, 610, 615, 617, 620, 624, 625, 626, 630, 634, 639, 646, 647, 710, 718], "651": [12, 14, 15, 22, 23, 25, 30, 33, 38, 41, 43, 66, 68, 78, 93, 100, 107, 110, 118, 119, 120, 124, 127, 134, 138, 147, 151, 156, 160, 161, 165, 166, 172, 182, 185, 195, 214, 219, 224, 225, 226, 231, 234, 235, 236, 239, 241, 246, 250, 256, 262, 266, 267, 269, 280, 281, 290, 293, 294, 297, 299, 352, 354, 355, 356, 359, 360, 362, 364, 369, 374, 376, 378, 389, 399, 405, 406, 416, 434, 469, 502, 523, 553, 554, 559, 572, 584, 585, 586, 618, 621, 635, 641, 649, 701, 702, 704, 707, 715, 716, 720, 722], "652": [366], "654": [15, 40, 68, 101, 133, 142, 154, 157, 168, 172, 176, 210, 214, 215, 242, 244, 272, 291, 357, 390, 407, 409, 417, 467, 473, 519, 529, 555, 644, 713, 714], "657": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 351, 352, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365, 366, 367, 368, 369, 370, 371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388, 389, 390, 391, 392, 393, 394, 395, 396, 397, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 435, 436, 437, 438, 439, 440, 441, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471, 472, 473, 474, 475, 476, 477, 478, 479, 480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 495, 496, 497, 498, 499, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546, 547, 548, 549, 550, 551, 552, 553, 554, 555, 556, 557, 558, 559, 560, 561, 562, 563, 564, 565, 566, 567, 568, 569, 570, 571, 572, 573, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589, 590, 591, 592, 593, 594, 595, 596, 597, 598, 599, 600, 601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611, 612, 613, 614, 615, 616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636, 637, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649, 650, 701, 702, 703, 704, 705, 706, 707, 708, 709, 710, 711, 712, 713, 714, 715, 716, 717, 718, 719, 720, 722], "658": [391], "659": [90, 109, 111, 126, 130, 134, 170, 192, 198, 208, 229, 260, 264, 276, 395, 396, 429, 492, 540, 582, 584, 592, 601, 608, 616, 633], "668": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119, 120, 121, 122, 123, 124, 125, 126, 127, 128, 129, 130, 131, 132, 133, 134, 135, 136, 137, 138, 139, 140, 141, 142, 143, 144, 145, 146, 147, 148, 149, 150, 151, 152, 153, 154, 155, 156, 157, 158, 159, 160, 161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 171, 172, 173, 174, 175, 176, 177, 178, 179, 180, 181, 182, 183, 184, 185, 186, 187, 188, 189, 190, 191, 192, 193, 194, 195, 196, 197, 198, 199, 200, 201, 202, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220, 221, 222, 223, 224, 225, 226, 227, 228, 229, 230, 231, 232, 233, 234, 235, 236, 237, 238, 239, 240, 241, 242, 243, 244, 245, 246, 247, 248, 249, 250, 251, 252, 253, 254, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 265, 266, 267, 268, 269, 270, 271, 272, 273, 274, 275, 276, 277, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 351, 352, 353, 354, 355, 356, 357, 358, 359, 360, 361, 362, 363, 364, 365, 366, 367, 368, 369, 370, 371, 372, 373, 374, 375, 376, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386, 387, 388, 389, 390, 391, 392, 393, 394, 395, 396, 397, 398, 399, 400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 419, 420, 421, 422, 423, 424, 425, 426, 427, 428, 429, 430, 431, 432, 433, 434, 435, 436, 437, 438, 439, 440, 441, 442, 443, 444, 445, 446, 447, 448, 449, 450, 451, 452, 453, 454, 455, 456, 457, 458, 459, 460, 461, 462, 463, 464, 465, 466, 467, 468, 469, 470, 471, 472, 473, 474, 475, 476, 477, 478, 479, 480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 495, 496, 497, 498, 499, 500, 501, 502, 503, 504, 505, 506, 507, 508, 509, 510, 511, 512, 513, 514, 515, 516, 517, 518, 519, 520, 521, 522, 523, 524, 525, 526, 527, 528, 529, 530, 531, 532, 533, 534, 535, 536, 537, 538, 539, 540, 541, 542, 543, 544, 545, 546, 547, 548, 549, 550, 551, 552, 553, 554, 555, 556, 557, 558, 559, 560, 561, 562, 563, 564, 565, 566, 567, 568, 569, 570, 571, 572, 573, 574, 575, 576, 577, 578, 579, 580, 581, 582, 583, 584, 585, 586, 587, 588, 589, 590, 591, 592, 593, 594, 595, 596, 597, 598, 599, 600, 601, 602, 603, 604, 605, 606, 607, 608, 609, 610, 611, 612, 613, 614, 615, 616, 617, 618, 619, 620, 621, 622, 623, 624, 625, 626, 627, 628, 629, 630, 631, 632, 633, 634, 635, 636, 637, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649, 650, 701, 702, 703, 704, 705, 706, 707, 708, 709, 710, 711, 712, 713, 714, 715, 716, 717, 718, 719, 720, 722] };

// src/data/rituals.json
var rituals_default = [{ id: 665, materials: [255, 296, 629], result: 362 }, { id: 666, materials: [29, 31, 101], result: 357 }, { id: 667, materials: [371, 372, 373], result: 374 }, { id: 670, materials: [27, 38, 58], result: 364 }, { id: 671, materials: [85, 298, 377], result: 360 }, { id: 673, materials: [201, 403, 483], result: 356 }, { id: 674, materials: [186, 261, 595], result: 365 }, { id: 675, materials: [1, 1, 1], result: 380 }, { id: 676, materials: [249, 395, 511], result: 701 }, { id: 677, materials: [14, 295, 547], result: 702 }, { id: 678, materials: [3, 64, 453], result: 703 }, { id: 679, materials: [160, 161, 535], result: 704 }, { id: 680, materials: [6, 47, 571], result: 705 }, { id: 691, materials: [168, 294, 604], result: 706 }, { id: 692, materials: [89, 449, 451], result: 710 }, { id: 693, materials: [102, 182, 220], result: 720 }, { id: 694, materials: [178, 269, 288], result: 709 }, { id: 695, materials: [166, 405, 416], result: 715 }, { id: 696, materials: [52, 480, 533], result: 717 }, { id: 697, materials: [239, 378, 621], result: 716 }, { id: 698, materials: [266, 635, 638], result: 708 }, { id: 699, materials: [146, 479, 485], result: 719 }, { id: 700, materials: [436, 441, 542], result: 718 }, { id: 721, materials: [7, 35, 417], result: 722 }];

// src/data/duelists.json
var duelists_default = [{ id: 1, name: "Simon Muran", handSize: 5 }, { id: 2, name: "Teana", handSize: 5 }, { id: 3, name: "Jono", handSize: 5 }, { id: 4, name: "Villager1", handSize: 5 }, { id: 5, name: "Villager2", handSize: 5 }, { id: 6, name: "Villager3", handSize: 5 }, { id: 7, name: "Seto", handSize: 10 }, { id: 8, name: "Heishin", handSize: 20 }, { id: 9, name: "Rex Raptor", handSize: 8 }, { id: 10, name: "Weevil Underwood", handSize: 8 }, { id: 11, name: "Mai Valentine", handSize: 10 }, { id: 12, name: "Bandit Keith", handSize: 12 }, { id: 13, name: "Shadi", handSize: 12 }, { id: 14, name: "Yami Bakura", handSize: 14 }, { id: 15, name: "Pegasus", handSize: 16 }, { id: 16, name: "Isis", handSize: 16 }, { id: 17, name: "Kaiba", handSize: 16 }, { id: 18, name: "Mage Soldier", handSize: 12 }, { id: 19, name: "Jono 2nd", handSize: 10 }, { id: 20, name: "Teana 2nd", handSize: 10 }, { id: 21, name: "Ocean Mage", handSize: 14 }, { id: 22, name: "High Mage Secmeton", handSize: 16 }, { id: 23, name: "Forest Mage", handSize: 14 }, { id: 24, name: "High Mage Anubisius", handSize: 16 }, { id: 25, name: "Mountain Mage", handSize: 14 }, { id: 26, name: "High Mage Atenza", handSize: 16 }, { id: 27, name: "Desert Mage", handSize: 14 }, { id: 28, name: "High Mage Martis", handSize: 16 }, { id: 29, name: "Meadow Mage", handSize: 14 }, { id: 30, name: "High Mage Kepura", handSize: 16 }, { id: 31, name: "Labyrinth Mage", handSize: 16 }, { id: 32, name: "Seto 2nd", handSize: 18 }, { id: 33, name: "Guardian Sebek", handSize: 20 }, { id: 34, name: "Guardian Neku", handSize: 20 }, { id: 35, name: "Heishin 2nd", handSize: 20 }, { id: 36, name: "Seto 3rd", handSize: 20 }, { id: 37, name: "DarkNite", handSize: 20 }, { id: 38, name: "Nitemare", handSize: 20 }, { id: 39, name: "Duel Master K", handSize: 15 }, { id: 40, name: "Iona (Dem\xF4nio)", handSize: 8 }, { id: 41, name: "Guarda Real", handSize: 5 }];

// src/data/decks.json
var decks_default = { starter: { name: "Deck Inicial do Duelista", cards: [122, 122, 138, 138, 168, 172, 180, 180, 189, 189, 200, 200, 200, 214, 253, 253, 280, 280, 282, 282, 296, 296, 298, 298, 299, 301, 315, 315, 323, 332, 333, 337, 339, 346, 348, 433, 561, 561, 603, 628] }, pools: { "1": [[9, 72], [17, 1], [18, 1], [19, 1], [20, 1], [21, 1], [24, 72], [58, 72], [123, 72], [167, 80], [192, 72], [289, 72], [338, 48], [343, 100], [387, 72], [394, 80], [395, 72], [397, 70], [398, 80], [399, 70], [402, 80], [411, 80], [428, 75], [469, 80], [475, 80], [484, 80], [499, 80], [504, 72], [527, 80], [547, 80], [548, 72], [635, 80]], "2": [[9, 2], [24, 300], [56, 2], [58, 300], [105, 2], [123, 2], [167, 2], [192, 2], [197, 2], [278, 2], [289, 2], [338, 300], [344, 120], [387, 2], [393, 400], [394, 2], [395, 300], [397, 2], [398, 2], [399, 300], [402, 2]], "3": [[4, 2], [9, 120], [16, 2], [29, 2], [100, 2], [123, 120], [167, 72], [192, 120], [289, 120], [339, 72], [344, 120], [387, 120], [397, 120], [402, 72], [411, 120], [428, 120], [469, 72], [484, 120], [504, 120], [547, 120], [548, 120], [558, 72], [635, 120]], "4": [[24, 160], [58, 160], [167, 120], [339, 64], [350, 120], [393, 160], [394, 160], [395, 160], [398, 160], [399, 160], [402, 120], [469, 120], [475, 120], [484, 2], [485, 2], [488, 2], [499, 120], [504, 2], [516, 2], [527, 120], [541, 2], [547, 2], [548, 2], [558, 2], [563, 2], [635, 2], [644, 2]], "5": [[5, 16], [8, 10], [9, 1], [24, 1], [28, 1], [29, 20], [30, 1], [45, 36], [47, 10], [48, 20], [75, 10], [96, 36], [97, 44], [98, 4], [100, 16], [107, 10], [108, 44], [113, 16], [114, 16], [116, 16], [129, 16], [132, 1], [134, 10], [135, 1], [139, 44], [140, 1], [143, 16], [144, 20], [145, 10], [146, 1], [147, 16], [148, 16], [152, 1], [153, 1], [154, 1], [155, 10], [156, 16], [158, 10], [160, 16], [161, 16], [167, 1], [173, 20], [175, 16], [176, 10], [177, 20], [178, 10], [180, 10], [183, 10], [184, 16], [187, 16], [188, 16], [189, 20], [190, 10], [191, 1], [195, 10], [196, 1], [197, 1], [199, 36], [203, 20], [205, 32], [206, 40], [208, 16], [209, 8], [211, 2], [215, 16], [218, 16], [222, 8], [224, 16], [226, 16], [227, 2], [228, 2], [232, 8], [237, 1], [238, 8], [239, 16], [240, 16], [241, 1], [243, 40], [244, 20], [247, 16], [253, 8], [257, 1], [258, 1], [263, 1], [264, 8], [265, 32], [266, 16], [267, 16], [270, 2], [271, 16], [277, 16], [282, 8], [283, 8], [289, 1], [292, 19], [298, 8], [300, 19], [339, 32], [345, 64], [359, 3], [361, 1], [367, 1], [393, 1], [398, 1], [417, 16], [421, 13], [429, 18], [430, 1], [431, 1], [432, 19], [435, 1], [444, 1], [445, 1], [446, 1], [450, 1], [451, 41], [452, 3], [455, 1], [457, 1], [461, 3], [463, 35], [474, 1], [476, 9], [477, 18], [478, 9], [479, 16], [481, 18], [484, 1], [489, 16], [490, 13], [503, 43], [505, 19], [510, 9], [516, 1], [524, 1], [534, 19], [536, 9], [537, 6], [538, 16], [539, 19], [544, 9], [548, 1], [549, 1], [550, 1], [556, 19], [558, 1], [569, 16], [573, 9], [583, 1], [585, 9], [586, 18], [590, 16], [591, 3], [592, 13], [599, 1], [602, 1], [604, 18], [605, 28], [606, 41], [610, 41], [615, 1], [634, 1], [640, 19], [646, 1], [647, 1]], "6": [[4, 18], [9, 1], [24, 1], [28, 20], [29, 10], [30, 4], [40, 10], [45, 4], [47, 20], [48, 10], [59, 10], [61, 10], [65, 10], [96, 4], [97, 20], [98, 1], [100, 18], [108, 20], [113, 18], [114, 18], [116, 18], [118, 10], [132, 4], [133, 18], [135, 1], [138, 10], [139, 20], [140, 20], [141, 10], [142, 18], [143, 18], [144, 10], [146, 1], [152, 1], [153, 4], [154, 1], [155, 20], [167, 1], [169, 10], [172, 10], [173, 10], [175, 18], [177, 40], [178, 20], [180, 20], [181, 10], [188, 18], [189, 10], [190, 20], [191, 1], [196, 1], [197, 1], [199, 38], [203, 1], [205, 38], [206, 20], [211, 1], [215, 46], [218, 8], [224, 8], [226, 16], [227, 1], [228, 38], [231, 8], [237, 1], [239, 8], [241, 1], [243, 20], [244, 38], [247, 16], [250, 8], [252, 8], [253, 20], [257, 20], [258, 2], [260, 16], [263, 2], [264, 20], [265, 2], [266, 8], [269, 8], [270, 38], [276, 8], [277, 8], [279, 16], [282, 20], [283, 20], [288, 8], [289, 1], [292, 1], [295, 16], [296, 8], [298, 20], [300, 8], [339, 64], [345, 32], [359, 38], [361, 1], [367, 1], [387, 2], [393, 1], [394, 2], [395, 2], [397, 2], [398, 1], [399, 2], [402, 2], [410, 2], [411, 2], [417, 16], [422, 2], [429, 12], [430, 1], [431, 6], [432, 46], [435, 1], [444, 1], [445, 1], [446, 30], [450, 2], [451, 6], [452, 1], [455, 1], [457, 1], [461, 38], [463, 38], [474, 1], [477, 12], [478, 20], [479, 16], [481, 12], [484, 1], [489, 16], [503, 20], [505, 46], [516, 1], [524, 1], [530, 12], [534, 8], [537, 1], [538, 16], [539, 46], [548, 1], [549, 1], [550, 1], [556, 1], [558, 1], [559, 12], [568, 16], [569, 16], [573, 20], [580, 8], [583, 1], [585, 20], [588, 8], [590, 16], [591, 1], [592, 16], [599, 1], [602, 1], [605, 44], [606, 6], [610, 30], [612, 16], [615, 1], [634, 1], [640, 8], [646, 20], [647, 1]], "7": [[3, 12], [5, 12], [8, 1], [9, 48], [16, 48], [23, 12], [26, 12], [27, 64], [34, 12], [38, 8], [40, 1], [58, 64], [75, 1], [76, 1], [77, 12], [91, 12], [101, 1], [105, 48], [123, 64], [130, 32], [133, 1], [137, 32], [157, 1], [158, 1], [167, 32], [176, 1], [180, 1], [192, 48], [197, 48], [202, 32], [210, 12], [237, 32], [238, 1], [273, 1], [274, 1], [289, 48], [291, 1], [330, 12], [331, 12], [332, 12], [333, 12], [334, 12], [335, 12], [336, 64], [341, 10], [346, 10], [348, 32], [349, 32], [377, 12], [379, 12], [387, 48], [397, 32], [402, 32], [410, 48], [411, 32], [422, 48], [428, 48], [436, 48], [444, 32], [469, 32], [484, 32], [485, 32], [488, 64], [489, 1], [504, 48], [510, 1], [511, 1], [516, 48], [541, 32], [547, 64], [548, 48], [558, 64], [563, 32], [567, 1], [579, 4], [588, 1], [589, 12], [620, 1], [635, 32], [644, 64], [670, 64]], "8": [[17, 32], [18, 32], [19, 32], [20, 32], [21, 32], [35, 32], [37, 32], [38, 32], [57, 32], [67, 32], [69, 32], [217, 32], [320, 32], [337, 32], [342, 32], [347, 32], [356, 32], [358, 32], [360, 32], [369, 32], [370, 32], [371, 32], [372, 32], [373, 32], [385, 32], [386, 32], [390, 32], [391, 32], [401, 32], [407, 32], [426, 32], [427, 32], [442, 32], [453, 32], [467, 32], [471, 32], [500, 32], [509, 32], [564, 32], [613, 32], [645, 32], [657, 32], [661, 32], [669, 32], [672, 32], [686, 32], [687, 32], [688, 32], [689, 32], [703, 32], [704, 32], [705, 32], [706, 32], [707, 32], [708, 32], [709, 32], [710, 32], [711, 32], [713, 32], [714, 32], [715, 32], [716, 32], [717, 32], [718, 32]], "9": [[8, 16], [50, 32], [59, 1], [75, 16], [80, 1], [98, 24], [101, 32], [102, 32], [104, 32], [105, 16], [107, 16], [122, 32], [130, 16], [134, 16], [135, 32], [137, 16], [145, 16], [152, 32], [154, 32], [157, 32], [158, 16], [159, 32], [174, 32], [176, 16], [179, 32], [182, 32], [183, 16], [185, 32], [191, 32], [195, 16], [198, 30], [200, 30], [202, 16], [203, 16], [207, 30], [209, 16], [210, 30], [211, 30], [212, 30], [214, 32], [218, 4], [222, 16], [227, 30], [229, 30], [232, 16], [237, 16], [238, 16], [242, 32], [245, 32], [254, 32], [261, 30], [268, 32], [285, 30], [292, 16], [326, 64], [331, 40], [420, 32], [452, 30], [476, 16], [486, 32], [492, 32], [501, 24], [506, 32], [510, 16], [524, 24], [536, 16], [537, 24], [540, 30], [544, 16], [549, 36], [556, 16], [562, 24], [568, 2], [570, 1], [573, 1], [579, 34], [589, 30], [591, 30], [598, 34], [602, 34], [609, 30], [611, 34], [628, 24]], "10": [[3, 16], [8, 1], [10, 16], [23, 16], [25, 16], [28, 8], [30, 12], [34, 12], [40, 8], [50, 1], [53, 72], [56, 32], [59, 8], [60, 8], [61, 8], [64, 8], [65, 8], [72, 32], [75, 1], [76, 12], [80, 12], [103, 12], [109, 16], [110, 12], [112, 16], [115, 8], [116, 1], [118, 8], [119, 16], [120, 12], [121, 8], [123, 1], [132, 12], [138, 8], [140, 8], [141, 24], [146, 16], [153, 12], [157, 1], [158, 1], [162, 12], [164, 12], [165, 12], [169, 8], [171, 16], [172, 8], [180, 2], [181, 8], [196, 16], [201, 16], [209, 1], [219, 12], [220, 12], [221, 48], [225, 16], [231, 8], [233, 8], [234, 8], [235, 12], [236, 16], [238, 1], [241, 8], [246, 12], [248, 16], [250, 8], [251, 12], [252, 8], [256, 16], [257, 8], [258, 12], [259, 12], [262, 12], [263, 12], [269, 8], [272, 16], [273, 48], [274, 48], [276, 8], [278, 1], [280, 12], [284, 12], [288, 8], [290, 12], [291, 12], [293, 16], [294, 12], [296, 8], [299, 12], [305, 50], [306, 50], [330, 48], [354, 12], [361, 16], [363, 8], [367, 48], [381, 8], [397, 1], [406, 12], [414, 12], [430, 8], [431, 12], [435, 16], [445, 12], [450, 12], [455, 12], [457, 16], [474, 8], [476, 1], [477, 1], [478, 2], [479, 1], [480, 48], [485, 1], [488, 1], [489, 1], [496, 16], [499, 1], [501, 1], [502, 8], [506, 1], [510, 1], [514, 12], [534, 1], [543, 16], [546, 16], [547, 1], [550, 12], [552, 16], [553, 12], [560, 12], [561, 16], [562, 1], [566, 12], [567, 48], [570, 12], [574, 12], [576, 48], [579, 1], [580, 8], [584, 12], [588, 24], [589, 1], [599, 12], [600, 16], [601, 12], [603, 12], [608, 8], [609, 1], [615, 16], [616, 12], [620, 48], [629, 12], [640, 1], [642, 12], [643, 12], [646, 8], [647, 8]], "11": [[2, 8], [6, 16], [7, 20], [13, 64], [26, 16], [27, 16], [31, 16], [32, 8], [36, 16], [41, 20], [43, 16], [44, 20], [46, 16], [49, 16], [51, 16], [54, 20], [55, 16], [60, 8], [62, 80], [63, 2], [64, 8], [66, 16], [70, 20], [71, 16], [77, 16], [81, 8], [95, 12], [115, 8], [117, 64], [121, 8], [125, 64], [136, 16], [149, 16], [151, 16], [163, 16], [166, 16], [168, 12], [170, 8], [186, 48], [193, 16], [194, 16], [207, 1], [216, 16], [230, 16], [233, 8], [234, 8], [241, 8], [249, 16], [255, 16], [272, 1], [275, 16], [281, 16], [287, 16], [297, 16], [300, 1], [316, 20], [317, 20], [318, 80], [321, 20], [332, 20], [336, 20], [340, 20], [349, 20], [351, 8], [352, 8], [353, 16], [363, 8], [377, 8], [379, 8], [381, 8], [384, 16], [386, 1], [412, 16], [415, 20], [416, 20], [418, 16], [430, 8], [433, 20], [440, 16], [447, 16], [454, 16], [456, 16], [459, 16], [462, 8], [466, 40], [470, 16], [474, 8], [497, 16], [502, 8], [507, 8], [511, 16], [512, 16], [515, 16], [523, 8], [532, 8], [535, 20], [538, 1], [551, 8], [552, 1], [578, 20], [581, 40], [583, 12], [587, 16], [595, 48], [596, 8], [597, 16], [607, 20], [608, 8], [623, 16], [625, 16], [626, 16], [630, 16], [631, 8], [634, 12], [636, 32], [647, 8], [649, 12], [672, 20], [683, 20], [690, 20]], "12": [[2, 25], [6, 20], [7, 12], [9, 1], [13, 12], [24, 1], [26, 20], [27, 20], [30, 1], [31, 20], [32, 25], [36, 83], [41, 12], [43, 20], [44, 12], [46, 20], [49, 20], [51, 20], [54, 12], [55, 20], [62, 20], [66, 20], [70, 12], [71, 20], [78, 24], [81, 25], [83, 24], [86, 18], [91, 20], [95, 52], [96, 1], [97, 1], [98, 1], [108, 1], [117, 10], [125, 10], [127, 20], [128, 20], [132, 1], [135, 1], [136, 20], [139, 1], [146, 1], [149, 10], [153, 1], [154, 1], [163, 10], [168, 22], [170, 24], [197, 1], [203, 1], [215, 1], [216, 10], [228, 1], [230, 20], [241, 1], [249, 10], [275, 4], [283, 1], [287, 10], [297, 24], [325, 80], [351, 54], [352, 24], [353, 20], [359, 1], [368, 44], [377, 24], [379, 24], [384, 10], [391, 12], [394, 1], [404, 16], [405, 35], [406, 1], [410, 1], [411, 1], [412, 24], [414, 1], [415, 35], [416, 35], [417, 1], [418, 4], [420, 1], [421, 1], [422, 1], [433, 16], [440, 10], [447, 10], [448, 20], [460, 20], [462, 24], [466, 23], [470, 44], [493, 16], [497, 10], [498, 23], [507, 24], [511, 20], [512, 44], [514, 1], [517, 20], [523, 24], [532, 24], [539, 1], [544, 1], [548, 1], [551, 24], [556, 1], [580, 1], [585, 1], [587, 20], [595, 20], [596, 54], [597, 20], [621, 16], [624, 16], [625, 20], [626, 20], [631, 24], [636, 24], [643, 1], [648, 44], [658, 64]], "13": [[16, 32], [50, 20], [51, 1], [60, 1], [70, 1], [71, 1], [76, 1], [77, 1], [104, 32], [105, 32], [122, 20], [130, 45], [135, 20], [137, 45], [140, 1], [152, 64], [154, 20], [174, 32], [177, 1], [182, 20], [185, 32], [191, 20], [193, 1], [196, 1], [197, 32], [199, 1], [202, 40], [205, 1], [206, 1], [207, 32], [210, 32], [214, 20], [227, 16], [230, 1], [237, 40], [242, 20], [243, 1], [245, 20], [247, 1], [249, 1], [251, 1], [258, 1], [265, 1], [268, 20], [270, 1], [285, 16], [289, 16], [292, 4], [309, 36], [320, 36], [334, 48], [340, 36], [353, 1], [361, 1], [381, 1], [393, 1], [398, 1], [410, 32], [420, 20], [422, 32], [430, 1], [431, 1], [432, 1], [435, 1], [436, 100], [440, 1], [444, 132], [445, 1], [446, 1], [447, 1], [448, 1], [450, 1], [451, 1], [452, 16], [474, 1], [475, 1], [484, 10], [485, 40], [486, 30], [488, 32], [492, 20], [497, 1], [501, 40], [503, 1], [507, 1], [516, 32], [524, 132], [536, 4], [541, 40], [543, 1], [546, 1], [549, 64], [550, 1], [558, 20], [563, 40], [566, 1], [569, 1], [579, 30], [583, 1], [589, 32], [590, 1], [598, 30], [599, 1], [602, 30], [605, 1], [606, 1], [611, 30], [615, 1], [624, 1], [625, 1], [626, 1], [628, 40], [630, 1], [634, 1], [644, 30], [646, 1], [647, 1], [655, 32]], "14": [[2, 32], [14, 24], [16, 1], [32, 12], [34, 1], [42, 1], [44, 1], [78, 16], [81, 12], [83, 24], [86, 24], [87, 32], [89, 32], [91, 16], [93, 16], [94, 32], [104, 1], [106, 48], [109, 1], [111, 72], [114, 1], [115, 1], [124, 24], [126, 4], [127, 16], [128, 48], [129, 1], [130, 1], [131, 32], [134, 1], [142, 1], [143, 1], [144, 1], [145, 1], [150, 24], [170, 32], [174, 1], [179, 1], [183, 1], [184, 1], [190, 1], [192, 1], [198, 1], [204, 24], [208, 1], [213, 32], [216, 1], [220, 1], [229, 1], [253, 1], [259, 1], [260, 1], [264, 1], [268, 1], [276, 1], [284, 1], [311, 32], [323, 32], [335, 16], [336, 32], [341, 32], [349, 80], [351, 12], [352, 12], [362, 32], [363, 1], [366, 32], [368, 16], [377, 16], [379, 16], [387, 1], [395, 1], [396, 32], [404, 24], [405, 24], [413, 16], [425, 24], [428, 1], [429, 1], [433, 1], [448, 16], [460, 16], [462, 12], [468, 16], [486, 1], [487, 16], [491, 16], [492, 1], [493, 64], [495, 8], [498, 16], [507, 12], [508, 16], [517, 16], [519, 24], [523, 16], [525, 48], [530, 1], [532, 32], [540, 1], [542, 32], [551, 32], [557, 16], [574, 1], [578, 1], [584, 1], [592, 1], [593, 16], [596, 16], [601, 1], [608, 1], [612, 1], [614, 32], [616, 1], [621, 32], [622, 48], [624, 32], [628, 1], [631, 32], [632, 24], [633, 48], [636, 16], [639, 16], [641, 32], [648, 24], [683, 32], [689, 32], [690, 32]], "15": [[3, 8], [4, 8], [7, 8], [10, 8], [13, 8], [14, 8], [15, 32], [23, 8], [26, 8], [27, 8], [29, 8], [31, 8], [40, 8], [42, 48], [44, 8], [45, 8], [46, 8], [47, 8], [61, 8], [62, 8], [64, 8], [65, 8], [68, 8], [91, 8], [94, 8], [113, 8], [117, 8], [121, 8], [122, 8], [125, 8], [155, 8], [159, 8], [163, 8], [168, 8], [186, 8], [187, 8], [188, 8], [189, 8], [200, 8], [201, 8], [202, 8], [207, 8], [212, 8], [219, 8], [246, 8], [248, 8], [252, 8], [255, 8], [272, 8], [282, 8], [287, 8], [296, 8], [298, 8], [300, 8], [329, 120], [337, 160], [357, 48], [376, 32], [381, 48], [382, 48], [383, 48], [384, 48], [385, 48], [403, 8], [404, 8], [423, 32], [464, 8], [466, 8], [468, 8], [473, 24], [481, 8], [482, 24], [487, 8], [491, 8], [496, 8], [527, 8], [528, 48], [538, 8], [541, 8], [552, 8], [561, 8], [565, 24], [577, 64], [581, 8], [587, 8], [595, 8], [597, 8], [598, 8], [603, 8], [604, 8], [607, 8], [629, 8], [636, 8], [642, 8], [668, 120], [672, 120], [684, 120], [690, 120], [712, 48], [713, 8]], "16": [[4, 10], [7, 10], [10, 10], [31, 10], [60, 10], [70, 10], [71, 10], [73, 10], [89, 80], [94, 10], [122, 10], [131, 10], [140, 10], [150, 10], [152, 10], [168, 10], [177, 10], [193, 10], [196, 10], [199, 10], [200, 10], [205, 10], [206, 10], [217, 10], [223, 80], [227, 10], [230, 10], [243, 10], [247, 10], [249, 10], [251, 10], [258, 10], [265, 10], [270, 10], [289, 10], [292, 10], [296, 10], [298, 10], [334, 80], [341, 80], [348, 160], [349, 80], [353, 10], [357, 10], [361, 10], [383, 10], [393, 10], [398, 10], [430, 10], [431, 10], [432, 10], [435, 10], [436, 10], [439, 10], [440, 10], [442, 80], [443, 80], [444, 10], [445, 10], [446, 10], [447, 10], [448, 10], [449, 80], [450, 10], [451, 80], [452, 10], [474, 10], [484, 10], [494, 10], [497, 12], [503, 10], [507, 12], [519, 12], [524, 8], [542, 12], [543, 12], [546, 12], [549, 12], [550, 12], [561, 10], [565, 12], [583, 12], [593, 12], [599, 12], [602, 12], [603, 10], [605, 12], [606, 12], [613, 12], [615, 12], [617, 12], [624, 12], [625, 12], [626, 12], [634, 12], [639, 12], [646, 12], [647, 12], [664, 80], [672, 80], [692, 80]], "17": [[1, 45], [3, 1], [4, 1], [5, 1], [7, 1], [10, 1], [12, 24], [14, 24], [15, 18], [23, 1], [26, 1], [31, 1], [34, 1], [42, 18], [68, 24], [69, 1], [73, 24], [74, 24], [77, 1], [84, 24], [87, 24], [88, 24], [89, 16], [91, 4], [93, 32], [94, 32], [106, 24], [111, 16], [122, 1], [124, 24], [126, 24], [131, 16], [150, 24], [168, 2], [200, 1], [204, 24], [213, 32], [286, 24], [296, 1], [298, 1], [320, 32], [336, 32], [348, 32], [355, 24], [357, 32], [362, 16], [366, 16], [375, 24], [376, 16], [377, 2], [379, 2], [382, 16], [383, 64], [389, 24], [396, 32], [400, 24], [403, 24], [413, 32], [423, 8], [425, 24], [434, 32], [439, 24], [441, 24], [449, 24], [458, 24], [464, 24], [468, 32], [473, 16], [482, 16], [487, 32], [491, 32], [494, 32], [495, 32], [508, 32], [513, 32], [519, 24], [525, 24], [528, 16], [542, 16], [554, 23], [557, 32], [561, 1], [565, 16], [577, 8], [593, 32], [603, 1], [614, 16], [617, 24], [622, 24], [632, 24], [633, 24], [637, 24], [638, 24], [639, 32], [641, 24], [650, 32], [661, 64], [669, 32], [675, 45]], "18": [[3, 12], [5, 1], [6, 6], [7, 12], [10, 20], [13, 12], [25, 42], [41, 12], [44, 12], [48, 1], [53, 12], [54, 12], [58, 1], [60, 24], [64, 24], [70, 12], [76, 20], [77, 20], [80, 20], [83, 1], [84, 1], [86, 1], [87, 1], [88, 1], [95, 2], [102, 1], [103, 4], [109, 12], [112, 24], [115, 24], [117, 12], [119, 24], [121, 24], [125, 12], [136, 4], [137, 1], [146, 12], [148, 1], [149, 24], [151, 20], [162, 2], [163, 12], [164, 40], [166, 20], [169, 1], [171, 24], [173, 1], [175, 1], [178, 1], [181, 1], [186, 20], [193, 20], [194, 40], [196, 12], [201, 12], [204, 1], [216, 12], [220, 20], [222, 1], [225, 12], [232, 1], [233, 48], [234, 24], [236, 12], [240, 1], [241, 24], [242, 1], [245, 1], [248, 12], [249, 12], [254, 1], [255, 20], [256, 12], [259, 20], [261, 1], [269, 1], [271, 1], [272, 12], [275, 20], [277, 1], [279, 1], [280, 20], [281, 40], [287, 12], [288, 1], [291, 20], [293, 12], [295, 1], [297, 12], [335, 12], [341, 24], [346, 12], [361, 12], [363, 24], [367, 20], [377, 1], [379, 1], [381, 24], [384, 12], [402, 1], [406, 20], [412, 12], [418, 20], [430, 24], [435, 16], [440, 12], [445, 20], [447, 12], [454, 20], [455, 20], [456, 20], [457, 12], [459, 20], [474, 24], [480, 16], [490, 1], [496, 12], [497, 12], [498, 1], [502, 24], [504, 1], [514, 20], [515, 20], [523, 1], [535, 16], [550, 20], [552, 12], [560, 44], [561, 12], [563, 1], [574, 20], [578, 16], [581, 20], [583, 20], [599, 20], [600, 32], [603, 20], [607, 16], [608, 24], [611, 1], [615, 16], [616, 20], [620, 12], [623, 20], [630, 20], [634, 20], [643, 20], [647, 24], [649, 20], [650, 1]], "19": [[4, 8], [9, 8], [12, 72], [14, 72], [15, 72], [16, 36], [28, 40], [29, 36], [40, 36], [43, 72], [51, 72], [61, 72], [64, 72], [68, 72], [78, 72], [82, 72], [100, 36], [101, 36], [123, 8], [133, 36], [167, 8], [176, 8], [192, 8], [210, 8], [289, 8], [291, 36], [324, 80], [330, 70], [331, 70], [332, 70], [333, 70], [334, 70], [335, 70], [347, 100], [387, 8], [389, 72], [397, 8], [402, 8], [411, 8], [428, 8], [469, 8], [473, 36], [484, 8], [504, 8], [547, 8], [548, 8], [558, 8], [635, 8], [644, 8], [651, 80], [654, 80]], "20": [[24, 32], [58, 32], [90, 80], [109, 48], [111, 80], [126, 48], [130, 48], [134, 48], [170, 48], [192, 32], [198, 48], [208, 48], [229, 48], [260, 48], [264, 48], [276, 48], [312, 80], [320, 48], [321, 80], [330, 48], [331, 48], [332, 48], [333, 48], [334, 48], [335, 48], [393, 32], [395, 32], [396, 80], [399, 32], [429, 48], [492, 48], [540, 48], [582, 48], [584, 48], [592, 48], [601, 48], [608, 48], [616, 48], [633, 80], [659, 80]], "21": [[51, 16], [60, 8], [70, 8], [71, 8], [73, 48], [76, 8], [77, 8], [89, 40], [131, 48], [140, 8], [150, 48], [177, 2], [193, 8], [196, 8], [199, 2], [205, 2], [206, 2], [223, 48], [230, 16], [243, 2], [247, 2], [249, 16], [251, 8], [258, 8], [270, 2], [334, 160], [348, 48], [353, 16], [361, 8], [381, 8], [400, 48], [425, 48], [430, 8], [431, 8], [432, 2], [435, 8], [436, 48], [437, 48], [439, 48], [440, 16], [441, 48], [443, 48], [445, 8], [446, 2], [447, 16], [448, 16], [449, 48], [450, 8], [458, 48], [459, 8], [460, 16], [461, 8], [462, 16], [463, 6], [474, 8], [494, 48], [497, 16], [503, 8], [507, 16], [518, 48], [519, 48], [520, 48], [542, 48], [543, 8], [546, 8], [550, 8], [565, 48], [566, 8], [569, 8], [583, 8], [590, 8], [593, 48], [599, 8], [605, 8], [610, 48], [615, 8], [617, 48], [624, 16], [625, 16], [626, 16], [630, 8], [634, 8], [639, 48], [646, 8], [647, 8], [664, 120], [700, 48]], "22": [[2, 8], [14, 24], [32, 8], [34, 2], [35, 40], [42, 24], [44, 8], [60, 2], [70, 8], [71, 8], [73, 24], [78, 8], [81, 4], [83, 2], [86, 2], [87, 24], [89, 24], [90, 32], [91, 2], [93, 24], [94, 24], [106, 24], [109, 2], [111, 24], [115, 2], [124, 24], [126, 24], [127, 2], [128, 2], [131, 24], [140, 2], [150, 24], [170, 2], [193, 2], [196, 2], [204, 24], [213, 24], [216, 2], [220, 2], [223, 32], [230, 2], [249, 2], [251, 2], [258, 2], [259, 2], [276, 2], [284, 2], [311, 40], [315, 40], [323, 40], [328, 80], [334, 72], [337, 40], [351, 2], [352, 2], [353, 2], [361, 2], [362, 24], [363, 2], [366, 24], [368, 2], [372, 40], [373, 40], [377, 2], [379, 2], [396, 24], [404, 2], [405, 2], [413, 24], [425, 24], [430, 2], [431, 2], [433, 2], [435, 2], [437, 24], [439, 24], [440, 2], [441, 24], [442, 40], [443, 32], [445, 2], [447, 2], [448, 2], [449, 24], [450, 2], [458, 24], [459, 2], [460, 2], [462, 2], [468, 24], [474, 2], [487, 24], [491, 24], [493, 2], [494, 24], [495, 24], [497, 2], [498, 2], [507, 2], [508, 24], [517, 2], [518, 32], [519, 24], [520, 32], [523, 2], [525, 24], [532, 2], [542, 24], [543, 2], [546, 2], [550, 2], [551, 2], [557, 24], [565, 24], [574, 2], [578, 2], [582, 24], [583, 2], [584, 2], [593, 24], [596, 2], [599, 2], [601, 2], [608, 2], [614, 24], [615, 2], [616, 2], [617, 24], [619, 24], [621, 2], [622, 24], [624, 24], [625, 2], [626, 2], [631, 2], [632, 24], [633, 24], [636, 2], [639, 24], [641, 24], [646, 2], [647, 2], [648, 2], [672, 40], [710, 48]], "23": [[3, 16], [14, 32], [23, 16], [26, 24], [27, 16], [29, 16], [40, 2], [46, 16], [47, 24], [49, 24], [52, 32], [53, 24], [54, 24], [55, 24], [61, 24], [64, 24], [65, 24], [68, 32], [72, 24], [76, 2], [91, 24], [92, 32], [113, 24], [116, 24], [121, 24], [133, 2], [141, 24], [155, 24], [163, 24], [180, 2], [188, 24], [189, 24], [201, 24], [219, 24], [221, 24], [246, 24], [248, 24], [252, 24], [255, 24], [273, 2], [274, 2], [282, 24], [287, 24], [291, 2], [330, 160], [348, 48], [367, 24], [375, 32], [382, 32], [384, 24], [403, 32], [404, 24], [473, 2], [477, 24], [478, 24], [479, 24], [480, 24], [481, 24], [483, 32], [487, 32], [489, 2], [496, 24], [511, 2], [528, 24], [529, 2], [533, 24], [534, 24], [535, 24], [567, 2], [575, 24], [576, 24], [587, 24], [588, 2], [594, 2], [597, 24], [607, 24], [614, 24], [620, 2], [627, 24], [629, 24], [637, 2], [638, 2], [640, 24], [642, 24], [662, 120], [689, 48], [690, 46]], "24": [[3, 4], [10, 4], [14, 32], [23, 4], [25, 4], [26, 16], [27, 16], [28, 4], [30, 4], [34, 4], [40, 4], [46, 16], [49, 16], [52, 32], [53, 4], [54, 16], [55, 16], [57, 48], [59, 4], [60, 4], [61, 4], [64, 4], [65, 4], [67, 48], [68, 32], [72, 4], [76, 4], [80, 4], [91, 16], [92, 48], [103, 4], [109, 4], [110, 4], [112, 4], [115, 4], [118, 4], [119, 4], [120, 4], [121, 4], [132, 4], [138, 4], [140, 4], [141, 4], [146, 4], [153, 4], [162, 4], [163, 16], [164, 4], [165, 4], [169, 4], [171, 4], [172, 4], [181, 4], [196, 4], [201, 4], [219, 4], [220, 4], [221, 4], [225, 4], [231, 4], [233, 4], [234, 4], [235, 4], [236, 4], [241, 4], [246, 4], [248, 4], [250, 4], [251, 4], [252, 4], [255, 4], [256, 4], [257, 4], [258, 4], [259, 4], [262, 4], [263, 4], [269, 4], [272, 4], [273, 4], [274, 4], [276, 4], [280, 4], [284, 4], [287, 16], [288, 4], [290, 4], [291, 4], [293, 4], [294, 4], [296, 4], [299, 4], [304, 24], [305, 24], [306, 24], [308, 72], [310, 72], [319, 72], [330, 72], [348, 24], [354, 4], [361, 4], [363, 4], [367, 4], [375, 32], [381, 4], [382, 32], [384, 16], [403, 32], [404, 16], [406, 4], [414, 4], [430, 4], [435, 4], [445, 4], [450, 4], [453, 48], [455, 4], [457, 4], [473, 32], [474, 4], [480, 4], [483, 48], [487, 32], [496, 4], [502, 4], [511, 16], [514, 4], [528, 32], [529, 48], [533, 48], [535, 4], [543, 4], [546, 4], [550, 4], [552, 4], [560, 4], [561, 4], [566, 4], [567, 4], [570, 4], [574, 4], [575, 48], [576, 4], [584, 4], [587, 16], [588, 4], [594, 48], [597, 16], [599, 4], [600, 4], [601, 4], [603, 4], [607, 4], [608, 4], [614, 32], [615, 4], [616, 4], [620, 4], [627, 48], [637, 32], [638, 32], [643, 4], [647, 4], [672, 24], [678, 24], [717, 48]], "25": [[4, 24], [7, 32], [10, 32], [13, 32], [31, 32], [39, 32], [45, 24], [62, 32], [94, 32], [117, 32], [122, 32], [125, 32], [168, 64], [186, 32], [272, 32], [294, 64], [296, 32], [298, 32], [300, 32], [320, 64], [329, 120], [332, 160], [348, 40], [357, 32], [383, 32], [424, 32], [425, 32], [458, 32], [459, 32], [460, 32], [461, 32], [462, 32], [463, 32], [464, 32], [465, 32], [466, 32], [468, 32], [491, 32], [521, 32], [522, 32], [538, 32], [552, 32], [555, 32], [561, 32], [571, 32], [577, 32], [581, 32], [595, 32], [603, 32], [604, 64], [610, 32], [636, 32], [691, 48]], "26": [[2, 1], [6, 6], [7, 6], [10, 12], [13, 6], [26, 12], [27, 6], [31, 12], [32, 6], [36, 12], [37, 32], [39, 32], [41, 6], [43, 12], [44, 12], [46, 6], [47, 12], [49, 6], [51, 12], [54, 6], [55, 12], [60, 6], [62, 6], [63, 32], [64, 6], [66, 12], [69, 32], [70, 6], [71, 6], [77, 6], [81, 6], [94, 32], [95, 6], [115, 6], [117, 6], [121, 1], [125, 12], [136, 6], [149, 6], [151, 6], [163, 6], [166, 6], [168, 12], [170, 1], [186, 6], [193, 6], [194, 6], [216, 6], [217, 32], [230, 12], [233, 6], [234, 6], [241, 6], [249, 6], [255, 1], [272, 2], [275, 6], [281, 6], [287, 6], [296, 1], [297, 6], [315, 48], [318, 40], [324, 48], [327, 72], [332, 72], [337, 48], [348, 40], [351, 6], [352, 6], [353, 12], [358, 32], [363, 6], [371, 32], [377, 6], [379, 6], [381, 1], [383, 32], [384, 6], [386, 32], [412, 6], [415, 12], [416, 1], [418, 1], [424, 32], [425, 32], [427, 32], [430, 6], [433, 6], [440, 12], [447, 12], [454, 6], [456, 6], [458, 32], [459, 6], [460, 6], [462, 6], [464, 32], [465, 32], [466, 12], [467, 32], [468, 32], [470, 6], [474, 6], [491, 32], [497, 1], [502, 6], [507, 6], [511, 6], [512, 6], [515, 6], [521, 32], [522, 32], [523, 6], [532, 6], [535, 6], [551, 6], [552, 4], [555, 12], [561, 6], [571, 32], [577, 32], [578, 6], [581, 6], [583, 1], [587, 6], [595, 6], [596, 6], [597, 12], [603, 6], [607, 6], [608, 6], [613, 32], [623, 6], [625, 12], [626, 6], [630, 6], [631, 6], [634, 6], [636, 12], [647, 6], [649, 6], [669, 48], [672, 48], [680, 8], [706, 32], [711, 32], [712, 1], [713, 1]], "27": [[11, 40], [28, 20], [30, 20], [32, 40], [36, 40], [59, 20], [74, 20], [79, 40], [80, 40], [81, 40], [96, 40], [97, 40], [99, 40], [108, 20], [132, 20], [139, 20], [146, 20], [153, 20], [215, 20], [218, 20], [228, 20], [241, 20], [244, 20], [257, 20], [263, 20], [331, 160], [348, 48], [351, 20], [359, 20], [366, 40], [368, 40], [454, 40], [455, 20], [456, 20], [457, 20], [470, 20], [479, 20], [482, 40], [485, 20], [505, 20], [509, 40], [515, 20], [517, 20], [531, 40], [539, 20], [545, 40], [564, 40], [568, 20], [570, 20], [573, 20], [596, 40], [623, 20], [632, 40], [656, 128], [663, 128], [688, 60], [690, 60], [699, 64]], "28": [[2, 2], [3, 8], [6, 8], [11, 32], [22, 32], [23, 8], [25, 8], [26, 12], [28, 2], [30, 8], [32, 24], [33, 32], [34, 2], [35, 32], [36, 24], [42, 8], [44, 12], [59, 8], [74, 8], [77, 8], [79, 32], [80, 24], [81, 24], [83, 2], [84, 8], [85, 12], [86, 8], [87, 12], [88, 8], [90, 32], [91, 8], [92, 12], [95, 8], [99, 24], [103, 2], [106, 12], [112, 8], [115, 8], [119, 8], [128, 8], [132, 8], [136, 8], [146, 2], [149, 8], [153, 2], [162, 8], [164, 8], [169, 8], [171, 8], [181, 8], [194, 8], [204, 12], [213, 8], [216, 8], [220, 2], [233, 8], [241, 8], [257, 2], [259, 8], [263, 2], [269, 8], [281, 12], [284, 8], [288, 2], [322, 72], [324, 48], [326, 48], [331, 64], [342, 40], [351, 8], [363, 8], [366, 32], [368, 24], [372, 32], [377, 12], [378, 32], [379, 12], [385, 32], [391, 32], [401, 32], [426, 32], [433, 8], [453, 32], [454, 24], [455, 8], [456, 8], [457, 8], [470, 8], [471, 32], [472, 32], [482, 32], [493, 12], [495, 32], [498, 12], [500, 32], [509, 32], [515, 8], [517, 8], [523, 12], [525, 8], [526, 32], [531, 32], [532, 12], [545, 32], [551, 12], [560, 2], [564, 32], [570, 8], [574, 8], [578, 8], [596, 24], [600, 8], [619, 32], [622, 32], [623, 8], [631, 12], [632, 32], [650, 32], [672, 40], [719, 40]], "29": [[3, 24], [12, 32], [14, 32], [15, 32], [26, 24], [27, 24], [29, 16], [33, 32], [41, 24], [43, 24], [64, 24], [66, 24], [68, 32], [78, 24], [92, 32], [93, 32], [100, 16], [110, 24], [118, 24], [120, 24], [127, 24], [138, 24], [151, 24], [165, 24], [166, 24], [172, 24], [219, 24], [225, 24], [226, 16], [231, 24], [234, 24], [235, 24], [236, 24], [239, 16], [246, 24], [250, 24], [256, 24], [262, 24], [266, 16], [280, 24], [287, 24], [290, 24], [293, 24], [294, 24], [295, 16], [299, 24], [320, 32], [333, 160], [348, 32], [352, 24], [354, 24], [362, 32], [376, 32], [378, 32], [382, 32], [389, 32], [434, 32], [502, 24], [547, 32], [553, 24], [554, 32], [559, 16], [572, 32], [618, 32], [621, 24], [627, 32], [641, 32], [649, 24], [653, 128], [677, 40]], "30": [[3, 1], [7, 1], [10, 1], [12, 8], [14, 8], [15, 8], [23, 1], [26, 1], [27, 1], [31, 1], [33, 16], [34, 1], [37, 64], [38, 32], [39, 8], [41, 1], [42, 8], [43, 1], [52, 8], [64, 1], [66, 1], [68, 8], [69, 32], [73, 8], [74, 8], [77, 1], [78, 1], [82, 32], [84, 8], [85, 8], [87, 8], [88, 8], [89, 8], [90, 16], [91, 1], [92, 16], [93, 8], [94, 8], [106, 8], [110, 1], [111, 8], [118, 1], [120, 1], [124, 8], [126, 8], [127, 1], [131, 8], [138, 1], [150, 8], [151, 1], [165, 1], [166, 1], [168, 1], [172, 1], [204, 8], [213, 8], [217, 64], [219, 1], [225, 1], [231, 1], [234, 1], [235, 1], [236, 1], [239, 1], [246, 1], [256, 1], [262, 1], [280, 1], [286, 8], [287, 1], [290, 1], [293, 1], [294, 1], [296, 1], [299, 1], [301, 120], [302, 120], [304, 80], [333, 100], [348, 48], [352, 1], [354, 1], [355, 8], [358, 64], [362, 8], [366, 8], [369, 64], [374, 64], [375, 8], [376, 8], [377, 1], [378, 16], [379, 1], [382, 8], [383, 8], [386, 32], [389, 8], [396, 8], [400, 8], [403, 8], [409, 8], [413, 8], [419, 8], [423, 8], [424, 16], [425, 8], [427, 32], [434, 8], [437, 8], [438, 8], [439, 8], [441, 8], [449, 8], [458, 8], [464, 8], [468, 8], [473, 8], [482, 8], [487, 8], [491, 8], [494, 8], [495, 8], [502, 1], [508, 8], [513, 8], [519, 8], [520, 16], [521, 16], [525, 8], [528, 8], [533, 16], [542, 8], [545, 16], [553, 1], [554, 8], [555, 16], [557, 8], [561, 1], [565, 8], [571, 16], [572, 16], [577, 8], [582, 8], [593, 8], [603, 1], [614, 8], [617, 8], [618, 16], [619, 8], [621, 1], [622, 8], [627, 16], [632, 8], [633, 8], [637, 8], [638, 8], [639, 8], [641, 8], [649, 1], [650, 8], [672, 48], [684, 48], [690, 48], [697, 32], [701, 16]], "31": [[28, 12], [30, 12], [36, 12], [51, 12], [70, 12], [71, 12], [74, 24], [76, 12], [77, 12], [89, 24], [99, 24], [131, 24], [132, 12], [140, 12], [146, 12], [150, 24], [153, 12], [193, 12], [196, 12], [223, 24], [241, 12], [249, 12], [257, 12], [258, 12], [263, 12], [320, 48], [351, 12], [361, 12], [366, 24], [367, 12], [368, 12], [369, 48], [370, 48], [371, 48], [372, 48], [373, 48], [374, 48], [375, 24], [376, 24], [381, 12], [400, 24], [425, 24], [426, 48], [430, 12], [431, 12], [435, 12], [445, 12], [447, 12], [449, 24], [450, 12], [453, 48], [454, 12], [455, 12], [456, 12], [457, 12], [458, 24], [459, 12], [460, 12], [462, 12], [470, 12], [474, 12], [497, 12], [515, 12], [517, 12], [518, 24], [519, 24], [520, 24], [531, 24], [545, 24], [550, 12], [564, 48], [566, 12], [583, 12], [593, 24], [596, 12], [599, 12], [613, 48], [615, 12], [623, 12], [624, 12], [625, 12], [630, 12], [632, 24], [634, 12], [639, 24], [646, 12], [647, 12], [652, 24], [655, 24], [660, 120], [685, 64], [689, 64], [690, 60]], "32": [[1, 48], [2, 2], [6, 2], [7, 2], [12, 8], [15, 8], [22, 8], [27, 2], [31, 2], [33, 8], [35, 24], [37, 24], [38, 24], [39, 8], [41, 2], [43, 2], [46, 2], [63, 24], [66, 1], [69, 24], [74, 8], [77, 1], [78, 1], [79, 8], [82, 24], [89, 8], [90, 8], [91, 1], [92, 8], [93, 8], [99, 8], [127, 1], [151, 1], [166, 1], [217, 1], [223, 8], [337, 80], [342, 160], [348, 40], [352, 1], [358, 24], [364, 48], [369, 16], [370, 24], [371, 24], [372, 24], [373, 24], [374, 64], [376, 8], [377, 1], [378, 8], [379, 1], [385, 24], [386, 24], [389, 8], [390, 16], [391, 24], [392, 48], [401, 24], [407, 24], [426, 24], [427, 24], [434, 8], [442, 24], [453, 24], [465, 8], [467, 24], [471, 24], [500, 24], [509, 24], [522, 8], [529, 8], [531, 8], [554, 8], [564, 24], [571, 8], [572, 8], [594, 10], [613, 24], [618, 8], [621, 1], [627, 8], [641, 8], [645, 24], [649, 1], [661, 80], [669, 80], [672, 80], [675, 80], [685, 80], [688, 80], [690, 64], [712, 80], [713, 1]], "33": [[2, 4], [6, 4], [7, 4], [13, 4], [26, 4], [27, 4], [31, 4], [32, 4], [36, 4], [41, 4], [43, 4], [44, 4], [46, 4], [49, 4], [51, 4], [54, 4], [55, 4], [62, 4], [66, 4], [70, 4], [71, 4], [78, 4], [81, 4], [83, 4], [86, 4], [89, 28], [91, 4], [93, 28], [94, 28], [95, 4], [99, 28], [111, 28], [117, 4], [124, 28], [125, 4], [127, 4], [128, 4], [131, 28], [136, 4], [149, 4], [163, 4], [168, 4], [170, 4], [216, 4], [230, 4], [249, 4], [275, 4], [286, 28], [287, 4], [297, 4], [325, 80], [351, 4], [352, 4], [353, 4], [355, 28], [356, 80], [362, 28], [366, 28], [368, 4], [370, 64], [377, 4], [379, 4], [384, 4], [388, 28], [390, 64], [391, 64], [392, 80], [404, 4], [405, 4], [407, 64], [408, 28], [409, 28], [412, 4], [413, 28], [415, 4], [416, 4], [418, 4], [419, 28], [423, 28], [433, 4], [438, 28], [440, 4], [441, 28], [447, 4], [448, 4], [460, 4], [462, 4], [466, 4], [470, 4], [493, 4], [497, 4], [498, 4], [507, 4], [508, 28], [511, 4], [512, 4], [513, 28], [517, 4], [523, 4], [532, 4], [542, 28], [545, 28], [551, 4], [557, 28], [564, 64], [587, 4], [595, 4], [596, 4], [597, 4], [614, 28], [621, 4], [624, 4], [625, 4], [626, 4], [631, 4], [636, 4], [645, 64], [648, 4], [658, 64], [669, 160], [685, 64], [687, 64], [690, 36]], "34": [[2, 8], [6, 8], [7, 8], [13, 8], [22, 32], [35, 48], [41, 8], [42, 32], [44, 16], [54, 8], [70, 8], [77, 8], [83, 8], [84, 32], [85, 32], [86, 8], [87, 32], [88, 32], [95, 8], [106, 32], [117, 8], [125, 8], [128, 8], [136, 8], [149, 8], [151, 8], [163, 8], [166, 8], [178, 32], [186, 8], [193, 8], [194, 8], [204, 32], [213, 32], [216, 8], [249, 8], [255, 8], [269, 32], [275, 8], [281, 8], [287, 8], [288, 32], [297, 8], [320, 120], [335, 160], [348, 64], [365, 64], [372, 48], [377, 16], [379, 16], [384, 8], [385, 48], [391, 48], [401, 48], [412, 8], [418, 8], [433, 8], [440, 16], [447, 16], [454, 16], [456, 8], [459, 8], [471, 48], [472, 32], [493, 16], [495, 32], [497, 8], [498, 16], [500, 48], [515, 8], [523, 16], [525, 32], [526, 32], [532, 16], [535, 8], [551, 16], [578, 8], [607, 8], [619, 32], [622, 32], [623, 8], [630, 8], [631, 8], [650, 32], [672, 80], [694, 32], [707, 64]], "35": [[1, 32], [17, 64], [18, 64], [19, 64], [20, 64], [21, 64], [35, 16], [37, 16], [38, 16], [42, 8], [63, 16], [69, 16], [74, 8], [79, 8], [82, 16], [90, 8], [99, 8], [106, 8], [213, 8], [217, 32], [223, 8], [266, 64], [337, 120], [348, 64], [358, 16], [360, 32], [366, 8], [369, 16], [370, 16], [371, 16], [372, 16], [373, 16], [374, 64], [385, 16], [386, 16], [390, 16], [391, 16], [392, 32], [401, 16], [407, 16], [426, 16], [427, 16], [442, 16], [453, 16], [465, 8], [467, 16], [471, 16], [495, 8], [500, 16], [509, 16], [522, 8], [525, 8], [529, 8], [531, 8], [545, 8], [564, 16], [571, 8], [572, 8], [594, 8], [613, 16], [619, 8], [622, 8], [627, 8], [632, 8], [635, 64], [638, 64], [645, 16], [657, 160], [672, 80], [686, 120], [690, 48], [698, 64], [712, 8], [713, 32]], "36": [[1, 120], [22, 16], [35, 32], [37, 32], [38, 24], [63, 24], [69, 24], [79, 16], [82, 24], [84, 16], [85, 16], [87, 16], [88, 16], [90, 16], [92, 16], [99, 16], [204, 16], [217, 48], [223, 16], [337, 120], [358, 32], [369, 32], [370, 32], [371, 24], [372, 24], [373, 24], [374, 64], [378, 16], [380, 80], [385, 24], [386, 24], [390, 32], [391, 24], [392, 48], [401, 24], [407, 24], [426, 24], [427, 24], [442, 24], [453, 24], [465, 16], [467, 16], [471, 24], [472, 16], [500, 24], [509, 24], [522, 16], [526, 16], [529, 16], [531, 16], [564, 24], [571, 16], [572, 16], [594, 16], [613, 24], [627, 16], [645, 24], [650, 16], [669, 120], [672, 160], [686, 120], [712, 16], [713, 48]], "37": [[1, 32], [11, 4], [14, 1], [15, 4], [22, 8], [33, 8], [37, 16], [39, 8], [42, 1], [52, 4], [63, 16], [68, 1], [69, 16], [79, 4], [82, 16], [85, 8], [90, 4], [92, 8], [94, 1], [99, 4], [217, 32], [320, 80], [330, 80], [331, 80], [332, 80], [333, 80], [334, 80], [335, 80], [337, 80], [342, 80], [347, 80], [348, 80], [358, 16], [376, 1], [378, 8], [382, 1], [383, 1], [385, 16], [386, 16], [388, 4], [403, 1], [408, 4], [409, 4], [419, 4], [423, 1], [424, 4], [427, 16], [437, 4], [438, 4], [443, 6], [464, 1], [465, 4], [467, 16], [468, 1], [472, 4], [473, 1], [482, 1], [483, 4], [487, 1], [491, 1], [518, 4], [520, 4], [521, 4], [522, 4], [526, 4], [528, 1], [531, 4], [533, 4], [545, 4], [555, 4], [565, 1], [571, 4], [572, 4], [575, 4], [577, 1], [582, 4], [594, 4], [618, 4], [619, 4], [627, 4], [657, 80], [661, 80], [669, 80], [672, 80], [686, 80], [687, 80], [688, 80], [689, 80], [708, 80], [712, 4], [713, 32]], "38": [[1, 32], [35, 24], [37, 24], [38, 16], [57, 32], [63, 80], [67, 32], [69, 16], [79, 8], [82, 16], [90, 8], [99, 8], [217, 32], [223, 8], [358, 24], [364, 32], [369, 16], [370, 24], [371, 24], [372, 16], [373, 24], [374, 32], [380, 32], [385, 16], [386, 16], [390, 24], [391, 16], [392, 32], [401, 64], [407, 46], [424, 8], [426, 20], [427, 32], [442, 120], [443, 8], [453, 40], [465, 8], [467, 72], [471, 48], [500, 72], [509, 40], [518, 8], [520, 8], [522, 8], [529, 8], [531, 8], [555, 8], [564, 48], [571, 8], [572, 8], [594, 8], [613, 148], [627, 8], [645, 72], [703, 32], [704, 16], [705, 32], [706, 32], [707, 24], [708, 32], [709, 16], [710, 32], [711, 16], [712, 90], [713, 32], [714, 16], [715, 16], [716, 32], [717, 24], [718, 16]], "39": [[9, 72], [17, 1], [18, 1], [19, 1], [20, 1], [21, 1], [24, 72], [58, 72], [123, 72], [167, 80], [192, 72], [289, 72], [338, 48], [343, 100], [387, 72], [394, 80], [395, 72], [397, 70], [398, 80], [399, 70], [402, 80], [411, 80], [428, 75], [469, 80], [475, 80], [484, 80], [499, 80], [504, 72], [527, 80], [547, 80], [548, 72], [635, 80]], "40": [[5, 56], [6, 56], [9, 56], [24, 56], [25, 56], [30, 56], [36, 56], [48, 56], [58, 56], [83, 56], [84, 56], [86, 56], [88, 56], [95, 56], [96, 56], [97, 56], [98, 56], [102, 56], [103, 56], [108, 56], [112, 56], [119, 56], [132, 56], [135, 56], [136, 56], [139, 56], [197, 56], [302, 80], [303, 80], [322, 80], [331, 80], [335, 80], [350, 80], [548, 56]], "41": [[26, 75], [27, 75], [41, 70], [43, 70], [64, 70], [66, 75], [78, 80], [93, 70], [110, 65], [118, 65], [120, 60], [127, 65], [138, 60], [151, 60], [160, 65], [165, 60], [166, 60], [225, 60], [234, 65], [290, 60], [293, 60], [352, 60], [502, 55], [554, 55], [645, 90], [649, 45], [301, 125], [333, 125], [348, 75], [339, 28]] } };

// src/data/drops.json
var drops_default = { "1": { SAPow: [[2, 27], [9, 90], [10, 30], [16, 60], [19, 6], [24, 27], [25, 27], [30, 27], [41, 27], [46, 27], [47, 27], [48, 27], [58, 30], [59, 27], [65, 27], [105, 52], [123, 52], [130, 52], [137, 52], [167, 52], [192, 52], [197, 52], [202, 52], [237, 52], [238, 12], [289, 52], [333, 40], [381, 2], [387, 52], [397, 52], [402, 52], [410, 52], [411, 52], [422, 52], [436, 52], [444, 52], [469, 52], [484, 52], [485, 52], [488, 52], [504, 52], [516, 52], [547, 52], [548, 52], [558, 52], [563, 52], [635, 52]], BCD: [[9, 98], [16, 57], [19, 6], [24, 29], [47, 29], [48, 29], [58, 30], [102, 14], [105, 57], [123, 57], [130, 57], [137, 57], [167, 56], [192, 56], [197, 56], [202, 56], [237, 56], [238, 14], [289, 56], [301, 20], [333, 40], [387, 56], [397, 56], [402, 56], [410, 56], [411, 56], [422, 56], [436, 56], [444, 56], [469, 56], [484, 56], [485, 56], [488, 56], [504, 56], [516, 56], [547, 56], [548, 56], [558, 56], [563, 56], [635, 56], [677, 18], [681, 18], [690, 18]], SATec: [[9, 92], [16, 54], [19, 6], [24, 27], [47, 27], [48, 27], [58, 27], [102, 12], [105, 53], [123, 53], [130, 53], [137, 53], [167, 52], [192, 52], [197, 52], [202, 52], [237, 52], [238, 12], [289, 52], [301, 20], [313, 20], [314, 20], [333, 36], [336, 20], [349, 36], [387, 52], [397, 52], [402, 52], [410, 52], [411, 52], [422, 52], [436, 52], [444, 52], [469, 52], [484, 52], [485, 52], [488, 52], [504, 52], [516, 52], [547, 52], [548, 52], [558, 52], [563, 52], [635, 52], [676, 20], [677, 20], [681, 20], [682, 20], [690, 20]] }, "2": { SAPow: [[19, 6], [24, 180], [58, 180], [102, 12], [167, 180], [302, 16], [330, 30], [393, 176], [395, 176], [398, 176], [399, 176], [402, 176], [469, 176], [475, 176], [527, 176], [543, 12], [566, 12], [570, 6], [580, 6]], BCD: [[19, 6], [24, 180], [58, 180], [167, 180], [302, 16], [330, 30], [393, 180], [395, 178], [398, 178], [399, 178], [402, 178], [469, 178], [475, 178], [527, 178], [681, 14], [690, 15], [699, 1]], SATec: [[19, 6], [24, 170], [58, 170], [167, 168], [302, 16], [312, 15], [313, 15], [330, 30], [336, 15], [345, 15], [350, 30], [393, 170], [395, 170], [398, 170], [399, 170], [402, 168], [469, 168], [475, 168], [527, 168], [681, 15], [682, 15], [690, 15], [699, 1]] }, "3": { SAPow: [[4, 20], [16, 64], [20, 6], [29, 20], [50, 44], [61, 20], [100, 20], [104, 44], [105, 44], [122, 44], [130, 44], [135, 44], [137, 44], [152, 44], [154, 44], [174, 44], [182, 44], [185, 44], [191, 44], [197, 44], [202, 44], [207, 44], [210, 44], [214, 44], [237, 44], [242, 44], [245, 44], [268, 44], [333, 25], [410, 44], [420, 44], [422, 44], [436, 44], [444, 44], [485, 44], [486, 44], [488, 44], [492, 44], [501, 44], [516, 44], [524, 44], [549, 44], [558, 44], [563, 44], [570, 6], [579, 44], [580, 6], [581, 2], [588, 2], [589, 44], [598, 44], [607, 2], [611, 44], [616, 2], [651, 33], [681, 16]], BCD: [[16, 64], [20, 6], [50, 44], [104, 44], [105, 44], [122, 44], [130, 44], [135, 44], [137, 44], [152, 44], [154, 44], [174, 44], [182, 44], [185, 44], [191, 44], [197, 44], [202, 44], [207, 44], [210, 44], [214, 44], [237, 44], [242, 44], [245, 44], [268, 44], [301, 16], [302, 16], [333, 36], [343, 16], [410, 44], [420, 44], [422, 44], [436, 44], [444, 44], [485, 44], [486, 44], [488, 44], [492, 44], [501, 44], [516, 44], [524, 44], [549, 44], [558, 44], [563, 44], [579, 44], [588, 2], [589, 44], [598, 44], [611, 44], [651, 34], [677, 18], [681, 18], [690, 18]], SATec: [[16, 60], [20, 4], [50, 40], [104, 40], [105, 40], [122, 40], [130, 40], [135, 40], [137, 40], [152, 40], [154, 40], [174, 40], [182, 40], [185, 40], [191, 40], [197, 40], [202, 40], [207, 40], [210, 40], [214, 40], [237, 40], [242, 42], [245, 42], [268, 42], [301, 16], [302, 16], [310, 16], [311, 16], [333, 36], [336, 16], [343, 16], [344, 18], [410, 42], [420, 42], [422, 42], [436, 42], [444, 42], [485, 42], [486, 42], [488, 42], [492, 42], [501, 42], [516, 42], [524, 42], [549, 42], [558, 42], [563, 42], [579, 42], [589, 42], [598, 42], [611, 42], [651, 35], [654, 35], [677, 16], [679, 16], [681, 16], [683, 16], [690, 16]] }, "4": { SAPow: [[9, 74], [20, 6], [24, 74], [58, 74], [112, 12], [123, 74], [146, 12], [153, 12], [165, 12], [167, 74], [192, 74], [234, 12], [241, 12], [289, 74], [307, 16], [332, 32], [338, 32], [387, 74], [393, 74], [395, 74], [397, 74], [398, 74], [399, 74], [402, 74], [411, 74], [435, 12], [450, 12], [469, 74], [475, 74], [480, 12], [484, 74], [502, 12], [504, 74], [527, 74], [547, 74], [548, 74], [558, 74], [570, 10], [580, 8], [635, 74], [655, 16], [681, 16], [690, 16]], BCD: [[9, 76], [20, 6], [24, 76], [58, 76], [123, 76], [167, 76], [192, 76], [289, 76], [307, 18], [323, 18], [332, 35], [338, 35], [339, 35], [345, 18], [350, 35], [387, 76], [393, 76], [395, 75], [397, 75], [398, 75], [399, 75], [402, 75], [411, 75], [469, 75], [475, 75], [484, 75], [504, 72], [527, 72], [547, 72], [548, 72], [558, 72], [635, 75], [655, 18], [681, 18], [690, 18]], SATec: [[9, 60], [20, 6], [24, 60], [58, 60], [123, 60], [167, 60], [192, 60], [289, 60], [307, 16], [308, 16], [309, 16], [311, 16], [312, 16], [323, 16], [327, 16], [332, 32], [336, 18], [338, 32], [339, 32], [340, 32], [345, 18], [350, 32], [387, 60], [393, 60], [395, 60], [397, 60], [398, 60], [399, 60], [402, 60], [411, 60], [469, 60], [475, 60], [484, 60], [504, 60], [527, 60], [547, 60], [548, 60], [558, 60], [635, 60], [655, 20], [665, 12], [666, 12], [671, 12], [673, 12], [674, 12], [676, 12], [677, 12], [678, 12], [679, 12], [680, 12], [681, 24], [690, 22], [691, 12], [692, 12], [693, 12], [694, 12], [695, 12], [697, 12], [698, 12], [699, 12], [700, 12]] }, "5": { SAPow: [[9, 15], [10, 15], [19, 6], [23, 15], [24, 15], [25, 15], [30, 30], [34, 15], [36, 15], [40, 15], [45, 15], [53, 15], [59, 15], [61, 15], [65, 15], [80, 15], [96, 15], [97, 15], [98, 15], [102, 10], [103, 15], [108, 15], [109, 15], [110, 15], [115, 15], [118, 15], [119, 15], [120, 15], [121, 15], [132, 30], [135, 15], [138, 15], [139, 15], [140, 30], [141, 15], [152, 15], [154, 15], [162, 15], [164, 15], [167, 15], [169, 15], [171, 15], [172, 15], [177, 15], [181, 15], [191, 15], [196, 30], [197, 15], [199, 15], [201, 15], [203, 15], [205, 15], [206, 15], [211, 15], [215, 15], [219, 15], [220, 15], [221, 15], [225, 15], [227, 15], [228, 15], [231, 15], [233, 15], [236, 15], [237, 15], [238, 10], [243, 15], [244, 15], [246, 15], [248, 15], [250, 15], [251, 15], [256, 15], [257, 30], [258, 30], [259, 15], [262, 15], [263, 30], [265, 15], [269, 15], [270, 15], [272, 15], [273, 15], [274, 15], [276, 15], [280, 15], [289, 15], [290, 15], [291, 15], [292, 15], [293, 15], [294, 15], [296, 15], [335, 24], [393, 14], [394, 10], [398, 15], [406, 15], [414, 15], [432, 15], [444, 15], [446, 15], [451, 15], [452, 15], [461, 15], [463, 15], [484, 15], [496, 15], [503, 15], [514, 15], [516, 15], [524, 15], [548, 15], [549, 15], [552, 15], [556, 15], [558, 15], [567, 14], [576, 14], [584, 14], [586, 10], [591, 14], [592, 10], [601, 14], [602, 14], [605, 14], [606, 14], [608, 14], [610, 2], [620, 14], [629, 14], [642, 14], [643, 14]], BCD: [[9, 26], [19, 12], [24, 26], [40, 26], [45, 26], [61, 26], [65, 26], [96, 26], [97, 26], [98, 26], [102, 12], [108, 26], [118, 26], [135, 26], [138, 26], [139, 26], [140, 26], [141, 26], [152, 26], [154, 26], [162, 26], [167, 26], [169, 26], [172, 26], [177, 26], [181, 26], [191, 26], [197, 26], [199, 26], [203, 26], [205, 26], [206, 26], [211, 26], [215, 26], [219, 26], [227, 26], [228, 26], [231, 26], [237, 26], [238, 12], [243, 26], [244, 26], [250, 26], [257, 26], [259, 26], [262, 26], [265, 26], [269, 26], [270, 26], [276, 26], [289, 26], [292, 26], [296, 26], [304, 30], [335, 60], [393, 26], [394, 12], [398, 26], [432, 26], [444, 26], [446, 26], [451, 26], [452, 26], [461, 26], [463, 26], [484, 25], [503, 25], [516, 25], [524, 25], [548, 25], [549, 25], [556, 25], [558, 25], [586, 12], [591, 25], [592, 12], [602, 25], [605, 25], [606, 25], [610, 2], [629, 25], [642, 25]], SATec: [[9, 25], [19, 12], [24, 25], [45, 25], [96, 25], [97, 25], [98, 25], [102, 12], [108, 25], [135, 25], [139, 25], [152, 23], [154, 23], [167, 23], [177, 23], [191, 23], [197, 23], [199, 23], [203, 23], [205, 23], [206, 23], [211, 23], [215, 23], [227, 23], [228, 23], [237, 23], [238, 12], [243, 23], [244, 23], [259, 23], [262, 23], [265, 23], [270, 23], [289, 23], [292, 23], [304, 32], [305, 32], [316, 32], [319, 32], [321, 32], [326, 32], [330, 33], [333, 33], [335, 33], [336, 32], [338, 34], [339, 32], [340, 32], [345, 32], [350, 32], [393, 23], [394, 12], [398, 23], [432, 23], [444, 23], [446, 23], [451, 23], [452, 23], [461, 23], [463, 23], [484, 23], [503, 23], [516, 23], [524, 23], [548, 23], [549, 23], [556, 23], [558, 23], [586, 10], [591, 23], [592, 10], [602, 23], [605, 23], [606, 23], [610, 2], [652, 32], [655, 32], [683, 32], [684, 32], [687, 32], [688, 32], [690, 32], [693, 32]] }, "6": { SAPow: [[4, 14], [9, 14], [20, 6], [23, 14], [24, 14], [30, 28], [34, 14], [40, 14], [45, 14], [47, 14], [53, 14], [59, 14], [61, 14], [65, 14], [96, 14], [97, 14], [98, 14], [103, 14], [108, 14], [109, 14], [110, 14], [118, 14], [119, 14], [120, 14], [132, 28], [133, 14], [135, 14], [138, 14], [139, 14], [140, 26], [141, 14], [142, 14], [152, 14], [154, 14], [155, 14], [162, 14], [167, 14], [169, 14], [171, 14], [172, 13], [177, 28], [178, 13], [180, 13], [181, 13], [190, 13], [191, 13], [196, 28], [197, 13], [199, 13], [201, 13], [203, 13], [205, 13], [206, 13], [211, 13], [215, 28], [219, 13], [221, 13], [225, 13], [227, 13], [228, 28], [231, 13], [236, 13], [237, 13], [243, 13], [244, 28], [246, 13], [248, 13], [250, 13], [251, 13], [253, 13], [256, 13], [257, 28], [258, 28], [260, 13], [262, 13], [263, 28], [264, 13], [265, 13], [269, 13], [270, 28], [272, 13], [273, 13], [274, 13], [276, 13], [279, 13], [282, 13], [283, 13], [289, 13], [290, 13], [292, 13], [293, 13], [294, 13], [295, 13], [296, 13], [298, 13], [335, 36], [393, 13], [394, 12], [398, 13], [414, 13], [432, 28], [444, 13], [446, 28], [451, 13], [452, 13], [461, 26], [463, 13], [478, 13], [484, 13], [496, 13], [503, 13], [516, 13], [524, 13], [548, 13], [549, 13], [552, 13], [556, 13], [558, 13], [567, 14], [568, 13], [573, 13], [576, 14], [584, 14], [585, 13], [588, 12], [591, 13], [592, 12], [601, 13], [602, 13], [605, 13], [606, 13], [612, 13], [620, 14], [629, 14], [642, 14], [652, 18]], BCD: [[4, 18], [9, 18], [20, 8], [24, 18], [40, 18], [45, 18], [47, 18], [59, 18], [61, 18], [65, 18], [96, 18], [97, 18], [98, 18], [108, 18], [118, 18], [133, 18], [135, 18], [138, 18], [139, 18], [140, 36], [141, 18], [142, 18], [152, 18], [154, 18], [155, 18], [162, 18], [167, 18], [169, 18], [172, 18], [177, 24], [178, 18], [180, 18], [181, 18], [190, 18], [191, 18], [197, 18], [199, 18], [203, 18], [205, 18], [206, 18], [211, 18], [215, 36], [219, 18], [227, 18], [228, 36], [231, 18], [237, 18], [243, 18], [244, 36], [250, 18], [253, 18], [257, 36], [260, 18], [262, 18], [263, 36], [264, 18], [265, 18], [269, 18], [270, 36], [276, 18], [279, 18], [282, 18], [283, 18], [289, 18], [292, 18], [295, 18], [296, 18], [298, 18], [304, 24], [335, 48], [393, 16], [394, 16], [398, 18], [432, 36], [444, 18], [446, 36], [451, 18], [452, 18], [461, 36], [463, 18], [478, 18], [484, 18], [503, 18], [516, 18], [524, 18], [548, 18], [549, 18], [556, 18], [558, 18], [568, 18], [573, 18], [585, 18], [588, 16], [591, 18], [592, 16], [602, 18], [605, 18], [606, 18], [612, 18], [629, 18], [642, 18], [652, 26]], SATec: [[4, 15], [9, 15], [20, 4], [24, 15], [45, 15], [47, 15], [96, 15], [97, 15], [98, 17], [108, 17], [133, 17], [135, 17], [139, 17], [140, 20], [142, 17], [152, 17], [154, 17], [155, 17], [167, 17], [177, 26], [178, 16], [180, 16], [190, 16], [191, 16], [197, 16], [199, 16], [203, 16], [205, 16], [206, 16], [211, 16], [215, 26], [227, 16], [228, 26], [237, 16], [243, 16], [244, 26], [253, 16], [260, 16], [264, 16], [265, 16], [270, 26], [279, 16], [282, 16], [283, 16], [289, 16], [290, 16], [292, 16], [295, 16], [298, 16], [304, 32], [306, 32], [317, 32], [319, 32], [321, 32], [326, 32], [331, 32], [334, 32], [335, 48], [336, 32], [338, 32], [339, 32], [340, 32], [345, 32], [350, 32], [393, 16], [394, 12], [398, 16], [432, 26], [444, 16], [446, 26], [451, 16], [452, 16], [461, 26], [463, 16], [478, 16], [484, 16], [503, 16], [516, 16], [524, 16], [548, 16], [549, 16], [556, 16], [558, 16], [568, 16], [573, 16], [585, 16], [588, 12], [591, 16], [592, 12], [602, 16], [605, 16], [606, 16], [612, 16], [652, 26], [655, 23], [683, 32], [684, 32], [687, 32], [688, 32], [690, 32], [693, 32]] }, "7": { SAPow: [[8, 44], [19, 5], [40, 21], [50, 20], [75, 116], [76, 44], [98, 20], [101, 44], [104, 20], [107, 20], [122, 20], [123, 20], [130, 20], [133, 20], [134, 20], [135, 20], [137, 20], [145, 20], [152, 20], [154, 20], [157, 44], [158, 44], [159, 20], [174, 20], [176, 44], [179, 20], [180, 20], [182, 20], [183, 20], [185, 20], [191, 20], [195, 20], [198, 20], [200, 20], [202, 20], [203, 20], [207, 21], [209, 21], [210, 38], [211, 21], [212, 21], [214, 21], [222, 21], [227, 21], [229, 21], [232, 21], [237, 21], [242, 21], [245, 21], [254, 21], [261, 21], [268, 21], [273, 21], [274, 21], [285, 21], [291, 21], [292, 21], [330, 34], [343, 16], [420, 21], [452, 21], [476, 21], [486, 21], [488, 21], [492, 21], [501, 21], [506, 21], [510, 44], [524, 21], [536, 21], [540, 21], [544, 21], [547, 21], [549, 21], [556, 21], [567, 21], [579, 44], [589, 44], [591, 21], [598, 21], [602, 21], [609, 21], [611, 21], [620, 21]], BCD: [[8, 42], [19, 5], [50, 21], [75, 115], [98, 21], [101, 42], [104, 21], [107, 21], [122, 21], [123, 21], [130, 21], [133, 21], [134, 21], [135, 21], [137, 21], [145, 21], [152, 21], [154, 21], [157, 42], [158, 42], [159, 21], [174, 21], [176, 38], [179, 21], [180, 21], [182, 21], [183, 21], [185, 21], [191, 21], [195, 21], [198, 21], [200, 21], [202, 21], [203, 21], [207, 21], [209, 21], [210, 41], [211, 21], [212, 21], [214, 21], [222, 21], [227, 21], [229, 21], [232, 21], [237, 21], [242, 21], [245, 22], [254, 22], [261, 22], [268, 22], [285, 22], [292, 22], [302, 18], [308, 18], [330, 35], [343, 18], [344, 18], [420, 22], [452, 22], [476, 22], [486, 22], [488, 22], [492, 22], [501, 22], [506, 22], [510, 44], [524, 22], [536, 22], [540, 22], [544, 22], [547, 22], [549, 22], [556, 22], [579, 44], [589, 44], [591, 22], [598, 22], [602, 22], [609, 22], [611, 22], [677, 18], [682, 18], [683, 18], [687, 18]], SATec: [[8, 40], [19, 5], [50, 17], [75, 100], [98, 19], [101, 40], [104, 19], [107, 19], [122, 19], [123, 19], [130, 19], [133, 19], [134, 19], [135, 19], [137, 19], [145, 20], [152, 19], [154, 19], [157, 38], [158, 38], [159, 18], [174, 18], [176, 38], [179, 18], [180, 18], [182, 18], [183, 18], [185, 18], [191, 18], [195, 18], [198, 18], [200, 18], [202, 18], [203, 18], [207, 18], [209, 18], [210, 38], [211, 18], [212, 18], [214, 18], [222, 18], [227, 18], [229, 18], [232, 18], [237, 18], [242, 18], [245, 18], [254, 18], [261, 18], [268, 18], [285, 18], [292, 18], [302, 20], [308, 20], [310, 18], [324, 18], [328, 18], [330, 42], [336, 32], [337, 18], [343, 20], [344, 20], [345, 20], [420, 18], [452, 18], [476, 18], [486, 18], [488, 18], [492, 18], [501, 18], [506, 18], [510, 38], [524, 18], [536, 18], [540, 18], [544, 18], [547, 18], [549, 18], [556, 18], [579, 38], [589, 38], [591, 18], [598, 18], [602, 18], [609, 18], [611, 18], [656, 32], [666, 18], [677, 18], [682, 20], [683, 20], [684, 20], [687, 20], [688, 20], [690, 18]] }, "8": { SAPow: [[2, 22], [19, 6], [20, 4], [21, 4], [30, 22], [34, 22], [35, 4], [36, 22], [38, 28], [42, 22], [44, 22], [74, 22], [79, 24], [90, 24], [96, 22], [97, 22], [98, 22], [99, 48], [104, 22], [106, 22], [108, 22], [114, 22], [115, 22], [129, 22], [132, 22], [135, 22], [139, 22], [142, 22], [143, 22], [144, 22], [145, 22], [154, 22], [174, 20], [179, 20], [183, 20], [184, 20], [190, 20], [203, 20], [213, 20], [215, 20], [220, 20], [223, 24], [228, 22], [237, 22], [244, 22], [253, 22], [257, 22], [259, 22], [263, 22], [268, 22], [366, 22], [368, 22], [370, 4], [371, 4], [372, 4], [373, 4], [385, 4], [386, 4], [390, 4], [391, 20], [401, 20], [407, 20], [426, 48], [427, 4], [442, 4], [453, 46], [455, 48], [457, 48], [465, 26], [467, 20], [470, 24], [471, 20], [500, 20], [505, 46], [509, 4], [518, 12], [522, 26], [525, 12], [529, 12], [531, 46], [532, 24], [564, 48], [571, 26], [572, 26], [593, 12], [594, 26], [599, 46], [613, 20], [623, 24], [627, 26], [631, 24], [632, 12], [634, 24], [645, 4], [646, 46], [707, 4], [713, 4], [714, 4]], BCD: [[2, 26], [19, 6], [30, 26], [34, 26], [36, 26], [42, 26], [44, 28], [74, 28], [79, 24], [90, 24], [96, 28], [97, 28], [98, 28], [99, 48], [104, 28], [106, 28], [108, 28], [114, 28], [115, 28], [129, 28], [132, 28], [135, 28], [139, 28], [142, 28], [143, 28], [144, 28], [145, 28], [154, 28], [174, 28], [179, 28], [183, 28], [184, 28], [190, 28], [203, 28], [213, 28], [215, 28], [220, 28], [223, 20], [228, 28], [237, 28], [244, 28], [253, 28], [257, 28], [259, 28], [263, 28], [268, 28], [366, 28], [368, 28], [455, 64], [457, 64], [465, 24], [470, 32], [505, 64], [518, 10], [522, 24], [525, 16], [529, 10], [531, 44], [532, 32], [571, 24], [572, 24], [593, 16], [594, 24], [599, 64], [623, 28], [627, 24], [631, 32], [632, 16], [634, 32], [646, 64]], SATec: [[2, 26], [19, 4], [30, 26], [34, 26], [36, 26], [42, 26], [44, 26], [74, 26], [96, 26], [97, 26], [98, 26], [104, 26], [106, 26], [108, 26], [114, 26], [115, 26], [129, 26], [132, 26], [135, 26], [139, 26], [142, 26], [143, 26], [144, 26], [145, 26], [154, 26], [174, 24], [179, 24], [183, 24], [184, 24], [190, 24], [203, 24], [213, 24], [215, 24], [220, 24], [228, 24], [237, 24], [244, 22], [253, 22], [257, 22], [259, 22], [263, 22], [268, 22], [303, 24], [313, 24], [315, 24], [320, 1], [321, 24], [322, 24], [323, 24], [331, 48], [336, 48], [337, 20], [342, 1], [343, 24], [344, 24], [345, 24], [347, 1], [366, 22], [368, 22], [455, 46], [457, 46], [470, 24], [505, 46], [525, 10], [532, 24], [593, 10], [599, 46], [623, 24], [631, 24], [632, 10], [634, 24], [646, 46], [657, 2], [661, 2], [665, 24], [672, 1], [676, 24], [682, 24], [683, 24], [684, 24], [686, 20], [687, 24], [688, 24], [690, 24], [693, 24], [695, 24]] }, "9": { SAPow: [[5, 18], [8, 18], [19, 6], [29, 18], [32, 70], [45, 18], [47, 18], [48, 18], [59, 36], [80, 72], [81, 72], [96, 16], [97, 16], [100, 17], [105, 36], [107, 16], [108, 16], [113, 17], [114, 17], [116, 17], [129, 17], [134, 17], [139, 17], [143, 17], [144, 17], [145, 17], [147, 17], [148, 17], [155, 17], [156, 17], [158, 17], [160, 17], [161, 17], [173, 17], [175, 17], [176, 17], [177, 17], [178, 17], [180, 17], [183, 17], [184, 17], [187, 17], [188, 17], [189, 17], [190, 17], [195, 17], [199, 17], [203, 17], [205, 17], [206, 17], [208, 17], [209, 17], [215, 17], [218, 52], [222, 17], [224, 17], [226, 17], [232, 17], [239, 17], [240, 17], [243, 17], [247, 17], [253, 17], [264, 17], [265, 17], [266, 17], [267, 17], [271, 17], [277, 17], [282, 17], [283, 17], [292, 17], [298, 17], [300, 17], [331, 34], [332, 34], [417, 17], [421, 17], [432, 17], [451, 17], [463, 17], [476, 17], [477, 17], [478, 17], [479, 17], [481, 17], [490, 17], [503, 17], [510, 17], [534, 17], [536, 17], [538, 17], [544, 17], [556, 17], [568, 35], [569, 17], [573, 52], [585, 17], [590, 17], [604, 17], [605, 17], [606, 17]], BCD: [[5, 19], [8, 19], [19, 6], [29, 19], [45, 19], [47, 19], [48, 19], [96, 19], [97, 19], [100, 19], [105, 38], [107, 19], [108, 19], [113, 19], [114, 19], [116, 19], [129, 19], [134, 19], [139, 19], [143, 19], [144, 19], [145, 19], [147, 19], [148, 19], [155, 19], [156, 19], [158, 19], [160, 19], [161, 19], [173, 19], [175, 19], [176, 19], [177, 19], [178, 19], [180, 19], [183, 19], [184, 19], [187, 19], [188, 19], [189, 19], [190, 19], [195, 19], [199, 19], [203, 19], [205, 19], [206, 19], [208, 19], [209, 19], [215, 19], [218, 52], [222, 19], [224, 19], [226, 19], [232, 19], [239, 19], [240, 19], [243, 19], [247, 19], [253, 19], [264, 19], [265, 19], [266, 19], [267, 19], [271, 19], [277, 19], [282, 19], [283, 19], [292, 19], [298, 19], [300, 19], [308, 19], [331, 48], [332, 48], [417, 19], [421, 19], [432, 19], [451, 19], [463, 19], [476, 19], [477, 19], [478, 19], [479, 19], [481, 19], [490, 19], [503, 19], [510, 19], [534, 19], [536, 19], [538, 19], [544, 19], [556, 19], [568, 36], [569, 19], [573, 52], [585, 19], [590, 19], [604, 19], [605, 19], [606, 19], [682, 20]], SATec: [[5, 18], [8, 18], [19, 6], [29, 18], [45, 18], [47, 18], [48, 18], [96, 16], [97, 16], [100, 16], [105, 32], [107, 16], [108, 16], [113, 16], [114, 16], [116, 16], [129, 16], [134, 16], [139, 16], [143, 16], [144, 16], [145, 16], [147, 16], [148, 16], [155, 16], [156, 16], [158, 16], [160, 16], [161, 16], [173, 16], [175, 16], [176, 16], [177, 16], [178, 16], [180, 16], [183, 16], [184, 16], [187, 16], [188, 16], [189, 16], [190, 16], [195, 16], [199, 16], [203, 16], [205, 16], [206, 16], [208, 16], [209, 16], [215, 16], [218, 48], [222, 16], [224, 16], [226, 16], [232, 16], [239, 16], [240, 16], [243, 16], [247, 16], [253, 16], [264, 16], [265, 16], [266, 16], [267, 16], [271, 16], [277, 16], [282, 16], [283, 16], [292, 16], [298, 16], [300, 16], [308, 36], [324, 36], [326, 36], [331, 64], [332, 64], [417, 16], [421, 16], [432, 16], [451, 16], [463, 16], [476, 16], [477, 16], [478, 16], [479, 16], [481, 16], [490, 16], [503, 16], [510, 16], [534, 16], [536, 16], [538, 16], [544, 16], [556, 16], [568, 26], [569, 16], [573, 52], [585, 16], [590, 16], [604, 16], [605, 16], [606, 16], [679, 32], [682, 36], [683, 48], [690, 32], [699, 32]] }, "10": { SAPow: [[3, 20], [8, 21], [10, 20], [13, 26], [19, 6], [25, 20], [41, 26], [44, 26], [49, 72], [50, 68], [53, 95], [54, 98], [55, 72], [70, 26], [77, 22], [80, 22], [109, 22], [115, 22], [116, 21], [119, 22], [121, 22], [123, 22], [125, 26], [141, 20], [149, 26], [157, 20], [158, 20], [164, 22], [166, 22], [171, 22], [180, 20], [186, 22], [193, 22], [194, 22], [196, 22], [201, 22], [209, 20], [220, 22], [221, 22], [225, 22], [233, 22], [236, 22], [248, 22], [255, 22], [256, 22], [259, 22], [272, 22], [273, 22], [274, 22], [280, 22], [291, 22], [293, 22], [330, 24], [367, 5], [397, 20], [406, 22], [412, 24], [459, 22], [476, 20], [477, 20], [478, 20], [479, 20], [485, 20], [488, 20], [496, 22], [501, 20], [506, 20], [510, 20], [511, 24], [514, 22], [534, 20], [547, 20], [552, 22], [567, 22], [576, 22], [579, 20], [589, 20], [608, 22], [609, 20], [620, 44], [643, 22]], BCD: [[3, 33], [8, 33], [10, 33], [19, 6], [25, 33], [50, 84], [53, 120], [77, 33], [80, 33], [109, 33], [115, 33], [116, 33], [119, 33], [121, 33], [123, 33], [141, 26], [157, 26], [158, 26], [164, 26], [166, 26], [171, 26], [180, 26], [186, 26], [193, 26], [194, 26], [196, 26], [201, 26], [209, 26], [220, 26], [221, 26], [225, 26], [233, 26], [236, 26], [248, 26], [255, 26], [256, 26], [259, 26], [272, 26], [273, 26], [274, 26], [280, 26], [291, 26], [293, 26], [330, 30], [367, 2], [397, 26], [406, 26], [459, 26], [476, 26], [477, 26], [478, 26], [479, 26], [485, 26], [488, 26], [496, 26], [501, 26], [506, 26], [510, 26], [514, 26], [534, 26], [547, 26], [552, 26], [567, 26], [576, 26], [579, 26], [589, 26], [608, 26], [609, 26], [620, 42], [643, 26], [683, 16]], SATec: [[8, 48], [19, 4], [50, 250], [116, 40], [123, 40], [141, 42], [157, 40], [158, 40], [180, 40], [209, 40], [305, 60], [306, 60], [310, 32], [325, 32], [330, 60], [336, 32], [338, 32], [339, 32], [340, 32], [343, 32], [344, 32], [345, 32], [350, 32], [397, 24], [476, 42], [477, 42], [478, 42], [479, 42], [485, 42], [488, 42], [501, 42], [506, 42], [510, 42], [534, 42], [547, 42], [579, 42], [589, 42], [609, 42], [662, 64], [666, 32], [677, 32], [683, 32], [684, 32], [688, 32], [690, 32], [693, 32], [695, 32], [699, 32]] }, "11": { SAPow: [[2, 32], [6, 32], [13, 94], [20, 8], [26, 32], [27, 32], [31, 32], [32, 32], [36, 32], [41, 32], [43, 32], [44, 32], [46, 32], [49, 32], [54, 32], [55, 32], [70, 32], [71, 32], [78, 32], [81, 30], [83, 30], [86, 30], [91, 30], [95, 30], [125, 94], [127, 30], [136, 30], [149, 30], [168, 30], [170, 30], [186, 62], [207, 62], [230, 30], [272, 62], [300, 62], [307, 18], [332, 40], [368, 30], [379, 30], [405, 30], [412, 30], [415, 30], [416, 30], [460, 30], [462, 30], [466, 94], [511, 30], [512, 30], [538, 62], [552, 62], [597, 30], [636, 94], [648, 30]], BCD: [[6, 40], [13, 120], [20, 10], [26, 40], [27, 40], [31, 40], [36, 40], [41, 40], [43, 40], [44, 40], [46, 40], [49, 40], [54, 40], [55, 40], [70, 40], [71, 40], [95, 40], [125, 120], [136, 40], [149, 40], [168, 40], [186, 80], [207, 80], [230, 40], [272, 80], [300, 80], [307, 26], [312, 26], [316, 60], [332, 60], [412, 40], [415, 40], [416, 40], [466, 120], [511, 40], [512, 40], [538, 80], [552, 80], [597, 40], [684, 26]], SATec: [[13, 136], [20, 10], [41, 46], [44, 46], [54, 46], [70, 46], [78, 46], [125, 132], [149, 45], [186, 90], [207, 90], [272, 90], [300, 90], [307, 32], [312, 32], [313, 32], [316, 64], [317, 72], [321, 32], [325, 32], [327, 32], [332, 64], [339, 32], [340, 32], [341, 32], [344, 32], [345, 32], [349, 32], [412, 45], [415, 45], [416, 45], [538, 90], [552, 90], [672, 64], [676, 32], [684, 36], [685, 36], [687, 36], [690, 32]] }, "12": { SAPow: [[2, 30], [9, 28], [19, 8], [24, 28], [30, 28], [32, 30], [36, 92], [78, 30], [81, 30], [83, 30], [86, 30], [91, 30], [95, 54], [96, 92], [97, 92], [98, 92], [108, 28], [127, 30], [132, 28], [135, 28], [139, 28], [154, 28], [170, 30], [197, 28], [203, 28], [215, 28], [228, 28], [275, 8], [283, 28], [297, 8], [331, 48], [335, 48], [368, 54], [379, 30], [405, 54], [406, 28], [410, 28], [411, 28], [412, 28], [414, 28], [415, 28], [416, 28], [417, 28], [418, 8], [420, 28], [421, 28], [422, 28], [460, 30], [462, 30], [498, 8], [512, 30], [514, 30], [544, 30], [548, 30], [556, 30], [585, 30], [614, 8], [636, 30], [643, 30], [648, 54], [658, 48]], BCD: [[9, 40], [19, 12], [24, 40], [30, 40], [36, 108], [95, 40], [96, 108], [97, 108], [98, 108], [108, 40], [132, 40], [135, 40], [139, 40], [154, 40], [197, 40], [203, 40], [215, 40], [228, 40], [275, 8], [283, 40], [297, 8], [319, 64], [325, 30], [331, 64], [335, 64], [406, 40], [410, 40], [411, 40], [412, 40], [414, 40], [415, 40], [416, 40], [417, 40], [418, 8], [420, 40], [421, 40], [422, 40], [498, 8], [512, 36], [514, 36], [544, 36], [548, 36], [556, 36], [585, 36], [614, 8], [643, 36], [658, 60], [684, 30]], SATec: [[9, 36], [19, 10], [24, 36], [30, 36], [96, 108], [97, 108], [98, 108], [108, 36], [132, 36], [135, 36], [139, 36], [154, 36], [197, 36], [203, 36], [215, 36], [228, 36], [275, 8], [283, 36], [297, 8], [319, 64], [320, 64], [322, 36], [325, 36], [331, 32], [335, 32], [406, 36], [410, 36], [411, 36], [412, 36], [414, 36], [415, 36], [416, 36], [417, 36], [418, 8], [420, 36], [421, 36], [422, 36], [498, 8], [514, 36], [544, 36], [548, 36], [556, 36], [585, 36], [614, 8], [643, 36], [658, 64], [660, 64], [679, 30], [684, 32], [685, 36], [688, 36], [690, 36], [695, 32]] }, "13": { SAPow: [[5, 10], [8, 12], [20, 8], [29, 10], [45, 10], [48, 10], [50, 10], [70, 54], [71, 54], [77, 24], [96, 10], [97, 10], [98, 10], [101, 10], [107, 12], [108, 12], [122, 12], [129, 12], [134, 12], [135, 12], [139, 12], [140, 32], [144, 12], [145, 12], [147, 12], [148, 12], [152, 42], [154, 12], [156, 12], [157, 12], [158, 12], [159, 12], [160, 12], [161, 12], [173, 12], [176, 12], [177, 24], [179, 12], [182, 12], [183, 12], [184, 12], [187, 12], [189, 12], [191, 12], [193, 24], [195, 12], [196, 24], [198, 12], [199, 20], [200, 12], [203, 12], [205, 20], [206, 32], [208, 12], [209, 12], [211, 12], [212, 12], [214, 12], [218, 12], [222, 12], [224, 12], [227, 32], [229, 12], [230, 24], [232, 12], [239, 12], [240, 12], [242, 12], [243, 32], [245, 12], [247, 20], [251, 24], [254, 12], [258, 24], [261, 12], [265, 32], [266, 12], [267, 12], [268, 12], [270, 20], [271, 12], [277, 12], [285, 32], [289, 20], [292, 32], [300, 12], [334, 28], [393, 20], [398, 20], [420, 12], [421, 12], [432, 20], [436, 20], [444, 20], [446, 20], [451, 32], [452, 32], [475, 20], [476, 12], [484, 20], [490, 12], [492, 12], [503, 32], [506, 12], [510, 12], [524, 20], [534, 12], [536, 32], [540, 12], [544, 12], [549, 32], [556, 12], [569, 20], [590, 20], [591, 12], [602, 32], [604, 12], [605, 20], [606, 32], [609, 12]], BCD: [[5, 12], [8, 12], [20, 8], [29, 12], [45, 12], [48, 12], [50, 12], [96, 12], [97, 12], [98, 12], [101, 12], [107, 12], [108, 12], [122, 12], [129, 12], [134, 12], [135, 12], [139, 12], [144, 12], [145, 12], [147, 12], [148, 12], [152, 44], [154, 12], [156, 12], [157, 12], [158, 12], [159, 12], [160, 12], [161, 12], [173, 12], [176, 12], [177, 24], [179, 12], [182, 12], [183, 12], [184, 12], [187, 12], [189, 12], [191, 12], [195, 12], [198, 12], [199, 20], [200, 12], [203, 12], [205, 20], [206, 44], [208, 12], [209, 12], [211, 12], [212, 12], [214, 12], [218, 12], [222, 12], [224, 12], [227, 44], [229, 12], [232, 12], [239, 12], [240, 12], [242, 12], [243, 44], [245, 12], [247, 22], [254, 12], [261, 12], [265, 44], [266, 12], [267, 12], [268, 12], [270, 28], [271, 12], [277, 12], [285, 44], [289, 20], [292, 44], [300, 12], [308, 20], [328, 20], [334, 44], [393, 20], [398, 22], [420, 12], [421, 12], [432, 22], [436, 22], [444, 22], [446, 22], [451, 44], [452, 44], [475, 22], [476, 12], [484, 22], [490, 12], [492, 12], [503, 44], [506, 12], [510, 12], [524, 22], [534, 12], [536, 44], [540, 12], [544, 12], [549, 44], [556, 12], [569, 22], [590, 22], [591, 12], [602, 44], [604, 12], [605, 22], [606, 44], [609, 12], [682, 20]], SATec: [[5, 10], [8, 12], [20, 6], [29, 12], [45, 12], [48, 12], [50, 12], [96, 12], [97, 12], [98, 12], [101, 12], [107, 12], [108, 12], [122, 12], [129, 12], [134, 12], [135, 12], [139, 12], [144, 12], [145, 12], [147, 12], [148, 12], [152, 32], [154, 12], [156, 12], [157, 12], [158, 12], [159, 12], [160, 12], [161, 12], [173, 12], [176, 12], [177, 24], [179, 12], [182, 12], [183, 12], [184, 12], [187, 12], [189, 12], [191, 12], [195, 12], [198, 12], [199, 20], [200, 12], [203, 12], [205, 20], [206, 30], [208, 12], [209, 12], [211, 12], [212, 12], [214, 12], [218, 12], [222, 12], [224, 12], [227, 30], [229, 12], [232, 12], [239, 12], [240, 12], [242, 12], [243, 30], [245, 12], [247, 20], [254, 12], [261, 12], [265, 32], [266, 12], [267, 12], [268, 12], [270, 20], [271, 12], [277, 12], [285, 32], [289, 20], [292, 32], [300, 12], [308, 24], [309, 24], [324, 24], [328, 24], [334, 36], [337, 36], [393, 20], [398, 20], [420, 12], [421, 12], [432, 20], [436, 20], [444, 20], [446, 20], [451, 30], [452, 30], [475, 20], [476, 12], [484, 20], [490, 12], [492, 12], [503, 30], [506, 12], [510, 12], [524, 20], [534, 12], [536, 30], [540, 12], [544, 12], [549, 30], [556, 12], [569, 20], [590, 20], [591, 12], [602, 30], [604, 12], [605, 20], [606, 30], [609, 12], [664, 40], [682, 24], [683, 24], [687, 24], [690, 24], [693, 24]] }, "14": { SAPow: [[2, 50], [16, 46], [20, 10], [34, 48], [44, 50], [104, 46], [109, 48], [114, 46], [115, 46], [128, 10], [129, 46], [130, 46], [134, 46], [142, 46], [143, 46], [144, 46], [145, 46], [170, 50], [174, 46], [179, 46], [183, 46], [184, 46], [190, 46], [192, 46], [198, 46], [208, 46], [216, 10], [220, 48], [229, 46], [253, 46], [259, 46], [260, 46], [264, 46], [268, 46], [276, 46], [287, 10], [334, 58], [387, 46], [395, 46], [433, 10], [486, 46], [492, 46], [540, 46], [578, 10], [584, 48], [587, 10], [601, 48], [608, 48], [612, 46], [630, 10]], BCD: [[16, 48], [20, 6], [34, 40], [104, 48], [109, 44], [114, 48], [115, 40], [128, 10], [129, 48], [130, 48], [134, 48], [142, 48], [143, 48], [144, 48], [145, 48], [174, 48], [179, 48], [183, 48], [184, 48], [190, 48], [192, 48], [198, 48], [208, 48], [216, 10], [220, 40], [229, 48], [253, 48], [259, 44], [260, 48], [264, 48], [268, 48], [276, 48], [287, 10], [311, 32], [323, 32], [334, 64], [350, 32], [387, 48], [395, 48], [433, 10], [486, 48], [492, 48], [540, 48], [578, 10], [584, 44], [587, 10], [601, 44], [608, 44], [612, 48], [630, 10], [684, 32]], SATec: [[16, 40], [20, 6], [104, 40], [114, 40], [128, 6], [129, 40], [130, 40], [134, 40], [142, 40], [143, 40], [144, 40], [145, 40], [174, 40], [179, 40], [183, 40], [184, 40], [190, 40], [192, 40], [198, 40], [208, 40], [216, 6], [229, 40], [253, 40], [260, 40], [264, 40], [268, 40], [276, 40], [287, 6], [311, 36], [312, 36], [323, 40], [334, 64], [350, 40], [387, 40], [395, 40], [433, 6], [486, 40], [492, 40], [540, 40], [578, 6], [587, 6], [612, 40], [630, 6], [653, 32], [661, 2], [665, 32], [666, 74], [668, 32], [671, 8], [672, 32], [673, 8], [674, 8], [676, 8], [677, 8], [678, 10], [679, 32], [680, 10], [684, 32], [685, 34], [688, 34], [690, 32], [691, 10], [692, 10], [693, 32], [694, 10], [695, 32], [697, 10], [698, 10], [699, 32], [700, 10]] }, "15": { SAPow: [[3, 34], [4, 34], [10, 34], [13, 34], [19, 8], [23, 34], [26, 34], [27, 34], [29, 34], [31, 34], [40, 66], [44, 36], [45, 36], [46, 36], [47, 36], [61, 36], [65, 36], [91, 36], [113, 36], [117, 8], [121, 36], [122, 36], [125, 36], [155, 36], [159, 36], [168, 36], [186, 36], [187, 36], [188, 36], [189, 36], [200, 36], [201, 36], [202, 36], [207, 36], [212, 36], [219, 36], [246, 36], [248, 36], [255, 36], [272, 36], [282, 36], [296, 36], [298, 36], [300, 36], [330, 30], [334, 30], [404, 8], [466, 36], [481, 36], [496, 36], [527, 36], [538, 36], [552, 36], [595, 8], [597, 36], [598, 36], [604, 36], [629, 36], [636, 36], [642, 36]], BCD: [[3, 44], [4, 40], [10, 44], [19, 12], [23, 44], [29, 40], [40, 80], [45, 80], [47, 38], [61, 38], [65, 38], [113, 38], [117, 12], [121, 40], [122, 38], [155, 38], [159, 38], [186, 40], [187, 38], [188, 38], [189, 38], [200, 38], [201, 40], [202, 38], [207, 38], [212, 38], [219, 38], [246, 40], [248, 40], [255, 38], [272, 38], [282, 38], [296, 38], [298, 38], [300, 38], [315, 32], [325, 32], [330, 64], [334, 64], [404, 12], [481, 38], [496, 38], [527, 38], [538, 38], [552, 38], [595, 12], [598, 38], [604, 38], [629, 38], [642, 38], [652, 32], [685, 64]], SATec: [[4, 32], [19, 8], [29, 32], [40, 64], [45, 34], [47, 34], [61, 34], [65, 34], [113, 34], [117, 6], [122, 34], [155, 34], [159, 34], [187, 34], [188, 34], [189, 34], [200, 34], [202, 34], [207, 34], [212, 34], [219, 34], [282, 36], [296, 36], [298, 36], [300, 36], [315, 36], [316, 36], [325, 36], [329, 64], [330, 64], [334, 64], [404, 8], [481, 36], [496, 36], [527, 36], [538, 36], [595, 8], [598, 36], [604, 36], [629, 36], [642, 36], [652, 36], [657, 64], [661, 2], [665, 32], [666, 32], [668, 64], [672, 32], [676, 32], [677, 32], [685, 64], [686, 64], [687, 32], [690, 32], [693, 32], [695, 32], [699, 32]] }, "16": { SAPow: [[4, 44], [10, 44], [20, 10], [31, 50], [70, 50], [71, 50], [122, 44], [140, 44], [152, 44], [168, 50], [177, 44], [193, 44], [196, 44], [199, 44], [200, 44], [205, 50], [206, 50], [227, 50], [230, 50], [243, 50], [247, 50], [249, 10], [251, 50], [258, 50], [265, 50], [270, 50], [289, 50], [292, 50], [296, 50], [298, 50], [331, 30], [334, 30], [393, 50], [430, 72], [431, 72], [440, 50], [448, 10], [454, 10], [456, 10], [517, 10], [530, 44], [550, 46], [596, 50], [615, 46], [621, 10], [625, 50], [626, 50], [649, 48]], BCD: [[4, 64], [10, 64], [20, 10], [122, 64], [140, 64], [152, 64], [177, 64], [193, 64], [196, 64], [199, 64], [200, 64], [205, 58], [206, 58], [227, 58], [243, 58], [247, 58], [249, 10], [251, 58], [258, 58], [265, 58], [270, 58], [289, 58], [292, 58], [296, 58], [298, 58], [307, 32], [315, 32], [331, 32], [334, 32], [393, 58], [430, 88], [431, 88], [448, 10], [454, 10], [456, 10], [517, 10], [530, 48], [550, 48], [615, 46], [621, 10], [649, 48], [686, 32]], SATec: [[4, 56], [20, 8], [122, 56], [140, 56], [152, 56], [177, 56], [199, 56], [200, 56], [205, 54], [206, 54], [227, 54], [243, 54], [247, 54], [249, 10], [265, 54], [270, 54], [289, 54], [292, 54], [296, 54], [298, 54], [307, 36], [311, 32], [315, 36], [316, 64], [317, 64], [319, 36], [321, 36], [322, 36], [328, 36], [331, 32], [334, 32], [340, 36], [393, 54], [431, 84], [448, 10], [454, 10], [456, 10], [517, 10], [530, 42], [621, 10], [656, 32], [661, 2], [663, 64], [664, 32], [665, 32], [672, 36], [676, 32], [686, 36], [687, 36], [690, 36]] }, "17": { SAPow: [[3, 140], [4, 70], [5, 140], [10, 70], [19, 12], [23, 140], [26, 152], [31, 80], [34, 142], [66, 12], [77, 130], [91, 148], [117, 12], [122, 64], [128, 12], [151, 12], [163, 12], [168, 80], [200, 64], [216, 12], [249, 12], [275, 12], [281, 12], [287, 12], [296, 64], [297, 12], [298, 64], [333, 60], [379, 140], [404, 12], [418, 12], [448, 12], [454, 12], [456, 12], [498, 12], [517, 12], [578, 12], [587, 12], [595, 12], [614, 12], [621, 12], [630, 12]], BCD: [[3, 174], [4, 86], [5, 174], [10, 86], [19, 12], [23, 174], [34, 174], [66, 12], [77, 174], [117, 12], [122, 84], [128, 13], [151, 13], [163, 13], [200, 84], [216, 13], [249, 13], [275, 13], [281, 13], [287, 13], [296, 84], [297, 13], [298, 84], [302, 48], [329, 48], [333, 84], [404, 13], [418, 13], [448, 13], [454, 13], [456, 13], [498, 13], [517, 13], [578, 13], [587, 13], [595, 13], [614, 13], [621, 13], [630, 13], [685, 84], [687, 84]], SATec: [[4, 86], [5, 174], [19, 12], [66, 12], [117, 12], [122, 84], [128, 12], [151, 12], [163, 12], [200, 84], [216, 12], [249, 12], [275, 12], [281, 12], [287, 12], [296, 84], [297, 12], [298, 84], [302, 56], [303, 56], [329, 56], [333, 88], [404, 12], [418, 12], [448, 12], [454, 12], [456, 12], [498, 12], [517, 12], [578, 12], [587, 12], [595, 12], [614, 12], [621, 12], [630, 12], [653, 80], [661, 40], [665, 40], [666, 40], [668, 40], [672, 40], [676, 40], [677, 40], [679, 40], [685, 84], [686, 84], [687, 84], [688, 84], [690, 40], [693, 40], [695, 40], [699, 40]] }, "18": { SAPow: [[5, 20], [6, 45], [13, 22], [20, 6], [25, 20], [26, 22], [27, 22], [31, 22], [32, 24], [36, 22], [41, 22], [43, 22], [44, 22], [46, 22], [48, 20], [49, 22], [54, 22], [55, 22], [58, 20], [70, 22], [71, 22], [77, 22], [81, 24], [83, 72], [86, 72], [95, 45], [103, 20], [115, 20], [119, 20], [121, 20], [125, 22], [136, 44], [137, 20], [148, 20], [149, 44], [162, 22], [164, 22], [166, 22], [168, 22], [169, 22], [170, 24], [171, 22], [173, 22], [175, 22], [178, 22], [181, 22], [186, 22], [193, 22], [194, 44], [222, 22], [230, 22], [232, 22], [233, 44], [240, 22], [242, 22], [245, 22], [254, 22], [255, 22], [261, 22], [269, 22], [271, 22], [277, 22], [279, 22], [281, 6], [295, 22], [335, 30], [379, 44], [402, 22], [412, 22], [415, 22], [416, 22], [459, 22], [462, 24], [466, 22], [490, 22], [504, 22], [511, 22], [512, 22], [563, 22], [597, 22], [608, 22], [611, 22], [636, 24]], BCD: [[5, 26], [6, 52], [13, 28], [20, 8], [25, 26], [26, 26], [27, 26], [31, 26], [36, 26], [41, 26], [43, 26], [44, 26], [46, 26], [48, 26], [49, 26], [54, 26], [55, 26], [58, 26], [70, 26], [71, 26], [77, 26], [95, 52], [103, 26], [115, 26], [119, 26], [121, 26], [125, 26], [136, 48], [137, 24], [148, 24], [149, 48], [162, 24], [164, 24], [166, 24], [168, 24], [169, 24], [171, 24], [173, 24], [175, 24], [178, 24], [181, 24], [186, 24], [193, 24], [194, 48], [222, 24], [230, 24], [232, 24], [233, 48], [240, 24], [242, 24], [245, 24], [254, 24], [255, 24], [261, 24], [269, 24], [271, 24], [277, 24], [279, 24], [281, 8], [295, 24], [303, 50], [335, 50], [402, 24], [412, 24], [415, 24], [416, 24], [459, 24], [466, 24], [490, 24], [504, 24], [511, 24], [512, 24], [563, 24], [597, 24], [608, 26], [611, 24]], SATec: [[5, 40], [20, 12], [25, 40], [48, 40], [58, 40], [103, 40], [115, 40], [119, 40], [121, 40], [137, 38], [148, 38], [162, 38], [164, 38], [169, 38], [171, 38], [173, 38], [175, 38], [178, 38], [181, 38], [222, 38], [232, 38], [233, 32], [240, 38], [242, 38], [245, 38], [254, 38], [255, 38], [261, 38], [269, 38], [271, 38], [277, 38], [279, 38], [281, 12], [295, 38], [303, 72], [304, 76], [321, 40], [325, 40], [335, 72], [402, 38], [490, 38], [504, 38], [563, 38], [611, 38], [655, 36], [683, 40], [684, 40], [685, 40], [686, 40], [688, 72], [690, 40]] }, "19": { SAPow: [[4, 22], [12, 24], [14, 24], [15, 24], [20, 8], [29, 22], [43, 22], [50, 44], [61, 22], [68, 24], [78, 22], [82, 24], [100, 22], [104, 44], [105, 44], [122, 44], [130, 44], [135, 44], [137, 44], [152, 44], [154, 44], [174, 44], [182, 44], [185, 44], [191, 44], [197, 44], [202, 44], [207, 44], [210, 44], [214, 44], [237, 44], [242, 42], [245, 42], [268, 42], [333, 16], [389, 4], [410, 42], [420, 42], [422, 42], [436, 42], [444, 42], [485, 42], [486, 42], [488, 42], [492, 42], [501, 42], [516, 42], [524, 42], [549, 42], [558, 42], [563, 42], [579, 42], [589, 42], [598, 42], [611, 42], [713, 8]], BCD: [[4, 23], [20, 6], [29, 23], [43, 23], [50, 46], [61, 23], [78, 23], [100, 23], [104, 46], [105, 46], [122, 46], [130, 46], [135, 46], [137, 46], [152, 46], [154, 46], [174, 46], [182, 46], [185, 46], [191, 46], [197, 46], [202, 46], [207, 46], [210, 46], [214, 46], [237, 46], [242, 44], [245, 44], [268, 44], [333, 22], [344, 20], [410, 44], [420, 44], [422, 44], [436, 44], [444, 44], [485, 44], [486, 44], [488, 44], [492, 44], [501, 44], [516, 44], [524, 44], [549, 44], [558, 44], [563, 44], [579, 44], [589, 44], [598, 44], [611, 44], [651, 20]], SATec: [[4, 18], [20, 4], [29, 18], [43, 18], [50, 38], [61, 18], [78, 18], [100, 18], [104, 38], [105, 38], [122, 38], [130, 38], [135, 38], [137, 38], [152, 38], [154, 38], [174, 38], [182, 38], [185, 38], [191, 38], [197, 38], [202, 38], [207, 38], [210, 38], [214, 38], [237, 38], [242, 44], [245, 44], [268, 44], [301, 20], [302, 20], [310, 21], [311, 21], [333, 20], [336, 20], [344, 22], [345, 22], [410, 44], [420, 44], [422, 44], [436, 44], [444, 44], [485, 44], [486, 44], [488, 44], [492, 44], [501, 44], [516, 44], [524, 44], [549, 44], [558, 44], [563, 44], [579, 44], [589, 44], [598, 44], [611, 44], [651, 22], [654, 22], [677, 20], [681, 16]] }, "20": { SAPow: [[19, 8], [24, 182], [58, 182], [167, 182], [330, 38], [393, 182], [395, 182], [398, 182], [399, 182], [402, 182], [469, 182], [475, 182], [527, 182]], BCD: [[19, 8], [24, 182], [58, 182], [167, 182], [330, 38], [393, 182], [395, 182], [398, 182], [399, 182], [402, 182], [469, 182], [475, 182], [527, 182]], SATec: [[19, 6], [24, 172], [58, 172], [167, 172], [302, 18], [312, 18], [330, 30], [336, 16], [345, 18], [350, 32], [393, 172], [395, 172], [398, 172], [399, 172], [402, 172], [469, 172], [475, 172], [527, 172], [681, 16], [699, 2]] }, "21": { SAPow: [[5, 12], [8, 12], [20, 6], [29, 12], [45, 12], [48, 12], [50, 12], [70, 52], [71, 52], [73, 52], [77, 24], [89, 24], [96, 12], [97, 12], [98, 12], [101, 12], [107, 12], [108, 12], [122, 12], [129, 12], [131, 26], [134, 12], [135, 12], [139, 12], [140, 24], [144, 12], [145, 12], [147, 12], [148, 12], [150, 26], [152, 34], [154, 12], [156, 12], [157, 12], [158, 12], [159, 12], [160, 12], [161, 12], [173, 12], [176, 12], [177, 24], [179, 12], [182, 12], [183, 12], [184, 12], [187, 10], [189, 10], [191, 10], [193, 22], [195, 10], [196, 22], [198, 10], [199, 22], [200, 10], [203, 10], [205, 22], [206, 34], [208, 10], [209, 10], [211, 10], [212, 10], [214, 10], [218, 10], [222, 10], [223, 24], [224, 10], [227, 34], [229, 10], [230, 22], [232, 10], [239, 10], [240, 10], [242, 10], [243, 34], [245, 10], [247, 22], [251, 22], [254, 10], [258, 22], [261, 10], [265, 34], [266, 10], [267, 10], [268, 10], [270, 22], [271, 10], [277, 10], [285, 34], [292, 34], [334, 30], [400, 24], [420, 10], [421, 10], [432, 22], [442, 2], [443, 24], [446, 22], [451, 34], [452, 34], [476, 10], [490, 10], [492, 10], [503, 34], [506, 10], [510, 10], [524, 22], [534, 10], [536, 34], [540, 10], [544, 10], [549, 34], [556, 10], [569, 22], [590, 22], [591, 10], [602, 34], [604, 10], [605, 22], [606, 34], [609, 10]], BCD: [[5, 12], [8, 12], [20, 6], [29, 12], [45, 12], [48, 12], [50, 12], [70, 56], [71, 56], [77, 24], [96, 12], [97, 12], [98, 12], [101, 12], [107, 12], [108, 12], [122, 12], [129, 12], [134, 12], [135, 12], [139, 12], [140, 24], [144, 12], [145, 12], [147, 12], [148, 12], [152, 38], [154, 12], [156, 12], [157, 12], [158, 12], [159, 12], [160, 12], [161, 12], [173, 12], [176, 12], [177, 24], [179, 12], [182, 12], [183, 12], [184, 12], [187, 12], [189, 12], [191, 12], [193, 24], [195, 12], [196, 24], [198, 12], [199, 24], [200, 12], [203, 12], [205, 24], [206, 38], [208, 12], [209, 12], [211, 12], [212, 12], [214, 12], [218, 12], [222, 12], [224, 12], [227, 38], [229, 12], [230, 24], [232, 12], [239, 12], [240, 12], [242, 12], [243, 40], [245, 12], [247, 24], [251, 24], [254, 12], [258, 24], [261, 12], [265, 40], [266, 12], [267, 12], [268, 12], [270, 24], [271, 12], [277, 12], [285, 40], [292, 40], [334, 30], [420, 12], [421, 12], [432, 24], [446, 26], [451, 40], [452, 40], [476, 12], [490, 12], [492, 12], [503, 40], [506, 12], [510, 12], [524, 24], [534, 12], [536, 40], [540, 12], [544, 12], [549, 40], [556, 12], [569, 24], [590, 24], [591, 12], [602, 40], [604, 12], [605, 24], [606, 40], [609, 12]], SATec: [[5, 12], [8, 12], [20, 6], [29, 12], [45, 12], [48, 12], [50, 12], [70, 50], [71, 50], [77, 22], [96, 12], [97, 12], [98, 12], [101, 12], [107, 12], [108, 12], [122, 12], [129, 12], [134, 12], [135, 12], [139, 12], [140, 22], [144, 12], [145, 12], [147, 12], [148, 12], [152, 36], [154, 12], [156, 12], [157, 12], [158, 12], [159, 12], [160, 12], [161, 12], [173, 12], [176, 12], [177, 22], [179, 12], [182, 12], [183, 12], [184, 12], [187, 10], [189, 10], [191, 10], [193, 20], [195, 10], [196, 20], [198, 10], [199, 20], [200, 10], [203, 10], [205, 20], [206, 34], [208, 10], [209, 10], [211, 10], [212, 10], [214, 10], [218, 10], [222, 10], [224, 10], [227, 34], [229, 10], [230, 20], [232, 10], [239, 10], [240, 10], [242, 10], [243, 34], [245, 10], [247, 20], [251, 20], [254, 10], [258, 20], [261, 10], [265, 34], [266, 10], [267, 10], [268, 10], [270, 20], [271, 10], [277, 10], [285, 34], [292, 34], [308, 24], [309, 24], [324, 24], [328, 24], [334, 30], [337, 36], [346, 24], [420, 10], [421, 10], [432, 20], [446, 20], [451, 34], [452, 34], [476, 10], [490, 10], [492, 10], [503, 34], [506, 10], [510, 10], [524, 20], [534, 10], [536, 34], [540, 10], [544, 10], [549, 34], [556, 10], [569, 20], [590, 20], [591, 10], [602, 34], [604, 10], [605, 20], [606, 34], [609, 10], [664, 24], [682, 20], [683, 20], [687, 20]] }, "22": { SAPow: [[2, 25], [12, 25], [14, 25], [15, 25], [20, 6], [34, 25], [42, 52], [44, 25], [68, 25], [73, 25], [74, 25], [84, 25], [87, 25], [88, 25], [89, 25], [90, 25], [93, 25], [104, 25], [106, 52], [109, 25], [114, 25], [115, 25], [124, 25], [126, 52], [129, 25], [130, 25], [131, 25], [134, 25], [142, 25], [143, 25], [144, 25], [145, 25], [150, 25], [170, 25], [174, 25], [179, 25], [183, 25], [184, 25], [190, 25], [198, 25], [204, 25], [208, 25], [213, 52], [220, 25], [229, 25], [253, 25], [259, 25], [260, 25], [264, 25], [268, 25], [276, 25], [286, 25], [334, 30], [366, 25], [376, 25], [383, 2], [400, 25], [403, 25], [413, 25], [425, 25], [441, 25], [464, 25], [468, 25], [486, 25], [491, 25], [492, 25], [508, 25], [513, 25], [528, 25], [540, 25], [582, 25], [584, 25], [601, 25], [608, 25], [612, 25], [633, 52], [638, 25], [650, 25]], BCD: [[2, 33], [14, 35], [20, 7], [34, 33], [44, 33], [87, 35], [89, 35], [93, 35], [104, 33], [106, 76], [109, 33], [114, 33], [115, 33], [124, 35], [129, 33], [130, 33], [131, 35], [134, 33], [142, 33], [143, 33], [144, 33], [145, 33], [150, 35], [170, 33], [174, 33], [179, 33], [183, 33], [184, 33], [190, 33], [198, 33], [204, 35], [208, 33], [213, 76], [220, 33], [229, 33], [253, 33], [259, 33], [260, 33], [264, 33], [268, 33], [276, 33], [334, 48], [366, 33], [413, 33], [425, 33], [468, 33], [486, 33], [491, 33], [492, 33], [508, 33], [513, 33], [540, 33], [584, 33], [601, 33], [608, 33], [612, 33], [633, 76], [650, 33]], SATec: [[2, 42], [20, 4], [34, 42], [44, 42], [104, 42], [109, 42], [114, 42], [115, 42], [129, 42], [130, 42], [134, 44], [142, 44], [143, 44], [144, 44], [145, 44], [170, 44], [174, 44], [179, 44], [183, 44], [184, 44], [190, 44], [198, 44], [208, 44], [220, 44], [229, 44], [253, 44], [259, 44], [260, 44], [264, 44], [268, 44], [276, 44], [311, 32], [312, 32], [323, 32], [334, 48], [350, 32], [486, 44], [492, 44], [540, 44], [584, 44], [601, 44], [608, 44], [612, 44], [653, 32], [661, 2], [665, 32], [666, 64], [672, 32], [684, 32], [685, 32], [688, 32]] }, "23": { SAPow: [[8, 46], [19, 6], [40, 24], [50, 24], [75, 120], [76, 46], [98, 24], [101, 46], [104, 24], [107, 24], [122, 24], [130, 24], [133, 24], [134, 24], [135, 24], [145, 24], [152, 24], [154, 24], [157, 44], [158, 44], [159, 20], [174, 20], [176, 44], [179, 20], [180, 20], [182, 20], [183, 20], [185, 20], [191, 20], [195, 20], [198, 20], [200, 20], [202, 20], [203, 20], [207, 20], [209, 20], [210, 44], [211, 20], [212, 20], [214, 20], [222, 20], [227, 20], [229, 20], [232, 20], [237, 20], [242, 20], [245, 20], [254, 20], [261, 20], [268, 20], [273, 20], [274, 20], [285, 20], [291, 20], [292, 20], [330, 30], [377, 2], [420, 20], [452, 20], [476, 20], [486, 20], [492, 20], [501, 20], [506, 20], [510, 48], [511, 20], [524, 20], [536, 20], [540, 20], [544, 20], [549, 20], [556, 20], [567, 20], [579, 44], [589, 44], [591, 20], [594, 24], [598, 20], [602, 20], [609, 20], [611, 20], [620, 20], [638, 24]], BCD: [[8, 42], [19, 6], [40, 22], [50, 22], [75, 117], [76, 42], [98, 22], [101, 42], [104, 22], [107, 22], [122, 22], [130, 22], [133, 22], [134, 22], [135, 22], [145, 22], [152, 22], [154, 22], [157, 42], [158, 42], [159, 22], [174, 22], [176, 42], [179, 22], [180, 22], [182, 22], [183, 22], [185, 22], [191, 22], [195, 22], [198, 22], [200, 22], [202, 22], [203, 22], [207, 22], [209, 22], [210, 42], [211, 22], [212, 22], [214, 22], [222, 22], [227, 22], [229, 22], [232, 22], [237, 22], [242, 22], [245, 22], [254, 22], [261, 22], [268, 22], [273, 22], [274, 22], [285, 22], [291, 22], [292, 22], [330, 30], [377, 1], [420, 22], [452, 22], [476, 22], [486, 22], [492, 22], [501, 22], [506, 22], [510, 42], [511, 22], [524, 22], [536, 22], [540, 22], [544, 22], [549, 22], [556, 22], [567, 22], [579, 42], [589, 42], [591, 22], [598, 22], [602, 22], [609, 22], [611, 22], [620, 22]], SATec: [[8, 39], [19, 5], [40, 19], [50, 19], [75, 105], [76, 39], [98, 19], [101, 39], [104, 19], [107, 19], [122, 19], [130, 19], [133, 19], [134, 19], [135, 19], [145, 19], [152, 19], [154, 19], [157, 38], [158, 38], [159, 18], [174, 18], [176, 38], [179, 18], [180, 18], [182, 18], [183, 18], [185, 18], [191, 18], [195, 18], [198, 18], [200, 18], [202, 18], [203, 18], [207, 18], [209, 18], [210, 38], [211, 18], [212, 18], [214, 18], [222, 18], [227, 18], [229, 18], [232, 18], [237, 18], [242, 18], [245, 18], [254, 18], [261, 18], [268, 18], [273, 18], [274, 18], [285, 18], [291, 18], [292, 18], [302, 20], [308, 20], [310, 20], [324, 20], [328, 20], [330, 36], [343, 18], [344, 18], [346, 20], [420, 18], [452, 18], [476, 18], [486, 18], [492, 18], [501, 18], [506, 18], [510, 38], [511, 18], [524, 18], [536, 18], [540, 18], [544, 18], [549, 18], [556, 18], [567, 18], [579, 38], [589, 38], [591, 18], [598, 18], [602, 18], [609, 18], [611, 18], [620, 18], [656, 36], [677, 18], [682, 18], [683, 18], [684, 18], [687, 18], [688, 18]] }, "24": { SAPow: [[3, 24], [8, 24], [10, 24], [13, 24], [19, 6], [25, 24], [41, 24], [44, 24], [49, 72], [50, 72], [53, 102], [54, 102], [55, 72], [70, 24], [77, 24], [80, 24], [109, 24], [115, 24], [116, 24], [119, 24], [121, 24], [125, 22], [141, 22], [149, 22], [157, 22], [158, 22], [164, 22], [166, 22], [171, 22], [180, 22], [186, 22], [193, 22], [194, 22], [196, 22], [201, 22], [209, 22], [220, 22], [221, 22], [225, 22], [233, 22], [236, 22], [248, 22], [255, 22], [256, 22], [259, 22], [272, 22], [273, 22], [274, 22], [280, 22], [291, 22], [293, 22], [330, 30], [367, 2], [406, 22], [412, 22], [459, 22], [476, 22], [477, 22], [478, 22], [479, 22], [496, 22], [501, 22], [506, 22], [510, 22], [511, 22], [514, 22], [534, 22], [552, 22], [567, 22], [576, 22], [579, 22], [589, 22], [594, 22], [608, 22], [609, 22], [620, 42], [638, 22], [643, 22]], BCD: [[3, 24], [8, 24], [10, 24], [13, 24], [19, 6], [25, 24], [41, 24], [44, 24], [49, 72], [50, 72], [53, 102], [54, 102], [55, 72], [70, 26], [77, 26], [80, 26], [109, 26], [115, 26], [116, 26], [119, 26], [121, 26], [125, 22], [141, 22], [149, 22], [157, 22], [158, 22], [164, 22], [166, 22], [171, 22], [180, 22], [186, 22], [193, 22], [194, 22], [196, 22], [201, 22], [209, 22], [220, 22], [221, 22], [225, 22], [233, 22], [236, 22], [248, 22], [255, 22], [256, 22], [259, 22], [272, 22], [273, 22], [274, 22], [280, 22], [291, 22], [293, 22], [330, 36], [367, 2], [406, 22], [412, 22], [459, 22], [476, 22], [477, 22], [478, 22], [479, 22], [496, 22], [501, 22], [506, 22], [510, 22], [511, 22], [514, 22], [534, 22], [552, 22], [567, 22], [576, 22], [579, 22], [589, 22], [608, 22], [609, 22], [620, 42], [638, 22], [643, 22]], SATec: [[3, 21], [8, 21], [10, 21], [13, 21], [19, 5], [25, 21], [41, 21], [44, 21], [49, 66], [50, 66], [53, 93], [54, 93], [55, 66], [70, 21], [77, 21], [80, 21], [109, 21], [115, 21], [116, 21], [119, 21], [121, 21], [125, 20], [141, 20], [149, 20], [157, 20], [158, 20], [164, 20], [166, 20], [171, 20], [180, 20], [186, 20], [193, 20], [194, 20], [196, 20], [201, 20], [209, 20], [220, 20], [221, 20], [225, 20], [233, 20], [236, 20], [248, 20], [255, 20], [256, 20], [259, 20], [272, 20], [273, 20], [274, 20], [280, 20], [291, 20], [293, 20], [305, 36], [306, 36], [325, 36], [330, 36], [406, 20], [412, 20], [459, 20], [476, 20], [477, 20], [478, 20], [479, 20], [496, 20], [501, 20], [506, 20], [510, 20], [511, 20], [514, 20], [534, 20], [552, 20], [567, 20], [576, 20], [579, 20], [589, 20], [608, 20], [609, 20], [620, 42], [643, 20], [662, 40], [683, 26], [684, 26], [688, 26]] }, "25": { SAPow: [[9, 72], [20, 8], [24, 72], [58, 72], [94, 12], [111, 12], [112, 11], [123, 72], [146, 11], [153, 11], [165, 11], [167, 72], [192, 72], [234, 11], [241, 11], [289, 72], [332, 20], [384, 11], [387, 72], [393, 72], [396, 12], [397, 72], [398, 72], [399, 72], [402, 72], [408, 12], [409, 12], [411, 72], [435, 11], [437, 12], [439, 12], [450, 11], [458, 12], [469, 72], [473, 12], [475, 72], [480, 11], [482, 12], [484, 70], [487, 12], [502, 11], [504, 70], [509, 6], [521, 12], [527, 70], [533, 12], [542, 12], [547, 70], [548, 70], [557, 12], [558, 70], [570, 11], [580, 11], [618, 11], [635, 70], [637, 12], [707, 6], [712, 12], [713, 2], [714, 6]], BCD: [[9, 72], [20, 6], [24, 72], [58, 72], [94, 10], [111, 10], [112, 10], [123, 72], [146, 10], [153, 10], [165, 12], [167, 74], [192, 74], [234, 12], [241, 12], [289, 74], [332, 32], [384, 12], [387, 74], [393, 74], [396, 10], [397, 74], [398, 74], [399, 74], [402, 74], [408, 10], [409, 10], [411, 74], [435, 12], [437, 10], [439, 10], [450, 12], [458, 10], [469, 74], [473, 10], [475, 74], [480, 12], [482, 10], [484, 72], [487, 10], [502, 12], [504, 72], [521, 10], [527, 72], [533, 10], [542, 10], [547, 72], [548, 72], [557, 10], [558, 72], [570, 12], [580, 12], [618, 10], [635, 72], [637, 10], [659, 2], [712, 6], [714, 2]], SATec: [[9, 56], [20, 4], [24, 56], [58, 56], [112, 8], [123, 56], [146, 8], [153, 8], [165, 8], [167, 56], [192, 56], [234, 8], [241, 8], [289, 56], [307, 18], [308, 18], [309, 18], [311, 18], [312, 18], [323, 20], [327, 20], [332, 36], [336, 20], [338, 36], [339, 36], [340, 36], [341, 24], [342, 10], [345, 18], [350, 36], [384, 8], [387, 56], [393, 56], [397, 56], [398, 56], [399, 60], [402, 60], [411, 60], [435, 8], [450, 8], [469, 60], [475, 60], [480, 8], [484, 60], [502, 8], [504, 60], [527, 60], [547, 60], [548, 60], [558, 60], [570, 8], [580, 8], [635, 60], [655, 18], [659, 12], [665, 8], [666, 8], [671, 8], [673, 8], [674, 8], [676, 8], [677, 8], [678, 8], [679, 8], [680, 8], [681, 12], [683, 16], [690, 12], [691, 8], [692, 8], [693, 8], [694, 8], [695, 8], [697, 8], [698, 8], [699, 8], [700, 8]] }, "26": { SAPow: [[2, 25], [6, 25], [13, 75], [20, 6], [26, 25], [27, 25], [31, 25], [32, 25], [36, 25], [41, 25], [43, 25], [44, 25], [46, 25], [49, 25], [54, 25], [55, 25], [70, 25], [71, 25], [78, 25], [81, 25], [83, 25], [86, 25], [89, 25], [91, 25], [95, 25], [125, 75], [127, 25], [131, 25], [136, 25], [149, 25], [168, 25], [170, 25], [186, 55], [207, 55], [230, 25], [272, 55], [332, 30], [366, 25], [368, 25], [379, 25], [386, 2], [405, 25], [412, 25], [415, 25], [416, 25], [460, 25], [462, 25], [464, 50], [465, 55], [466, 75], [467, 55], [468, 50], [491, 55], [511, 25], [512, 25], [522, 50], [538, 50], [552, 50], [577, 55], [597, 25], [636, 75], [648, 25]], BCD: [[2, 30], [6, 30], [13, 85], [20, 5], [26, 30], [27, 30], [31, 30], [32, 30], [36, 30], [41, 30], [43, 30], [44, 30], [46, 30], [49, 30], [54, 30], [55, 30], [70, 30], [71, 30], [78, 30], [81, 27], [83, 27], [86, 27], [89, 27], [91, 27], [95, 27], [125, 84], [127, 27], [131, 27], [136, 27], [149, 27], [168, 27], [170, 27], [186, 56], [207, 56], [230, 27], [272, 56], [332, 40], [366, 27], [368, 27], [379, 27], [405, 27], [412, 27], [415, 27], [416, 27], [460, 27], [462, 27], [464, 58], [466, 84], [468, 56], [491, 58], [511, 27], [512, 27], [538, 56], [552, 56], [597, 27], [636, 86], [648, 27]], SATec: [[2, 28], [6, 28], [13, 64], [20, 2], [26, 28], [27, 28], [31, 28], [32, 28], [36, 28], [41, 28], [43, 28], [44, 28], [46, 28], [49, 28], [54, 28], [55, 28], [70, 28], [71, 28], [78, 28], [81, 30], [83, 30], [86, 30], [91, 30], [95, 30], [125, 64], [127, 30], [136, 30], [149, 30], [168, 30], [170, 30], [186, 40], [207, 40], [230, 24], [272, 40], [307, 28], [312, 28], [313, 28], [316, 48], [317, 48], [321, 32], [325, 28], [327, 28], [332, 40], [368, 24], [379, 24], [405, 24], [412, 24], [415, 24], [416, 24], [460, 30], [462, 30], [466, 64], [468, 40], [511, 24], [512, 24], [538, 40], [552, 40], [597, 30], [636, 64], [648, 24], [672, 40], [676, 24], [684, 24], [685, 24], [687, 24]] }, "27": { SAPow: [[5, 18], [8, 18], [11, 80], [19, 6], [29, 18], [32, 66], [45, 18], [47, 18], [48, 18], [59, 34], [79, 80], [80, 64], [81, 64], [96, 16], [97, 16], [100, 16], [107, 16], [108, 16], [113, 16], [114, 16], [116, 16], [129, 16], [134, 16], [139, 16], [143, 16], [144, 16], [145, 16], [147, 16], [148, 16], [155, 16], [156, 16], [158, 16], [160, 16], [161, 16], [173, 16], [175, 16], [176, 16], [177, 16], [178, 16], [180, 16], [183, 16], [184, 16], [187, 16], [188, 16], [189, 16], [190, 16], [195, 16], [199, 16], [203, 16], [205, 16], [206, 16], [208, 16], [209, 16], [215, 16], [218, 52], [222, 16], [224, 16], [226, 16], [232, 16], [239, 16], [240, 16], [243, 16], [247, 16], [253, 16], [264, 16], [265, 16], [266, 16], [267, 16], [271, 16], [277, 16], [282, 16], [283, 16], [292, 16], [298, 16], [331, 32], [332, 32], [382, 2], [417, 16], [421, 16], [432, 16], [451, 16], [463, 16], [476, 16], [477, 16], [478, 16], [479, 16], [481, 16], [490, 16], [503, 16], [510, 16], [534, 16], [536, 16], [538, 16], [544, 16], [556, 16], [568, 32], [569, 16], [573, 52], [585, 16], [590, 16], [604, 16], [605, 16], [606, 16]], BCD: [[5, 18], [8, 18], [19, 6], [29, 18], [32, 70], [45, 18], [47, 18], [48, 18], [59, 36], [80, 64], [81, 64], [96, 18], [97, 18], [100, 18], [107, 18], [108, 18], [113, 18], [114, 18], [116, 18], [129, 18], [134, 18], [139, 18], [143, 18], [144, 18], [145, 18], [147, 18], [148, 18], [155, 18], [156, 18], [158, 18], [160, 18], [161, 18], [173, 18], [175, 18], [176, 18], [177, 18], [178, 18], [180, 18], [183, 18], [184, 18], [187, 18], [188, 18], [189, 18], [190, 18], [195, 18], [199, 18], [203, 18], [205, 18], [206, 18], [208, 18], [209, 18], [215, 18], [218, 48], [222, 18], [224, 18], [226, 18], [232, 18], [239, 18], [240, 18], [243, 18], [247, 18], [253, 18], [264, 18], [265, 18], [266, 18], [267, 18], [271, 18], [277, 18], [282, 18], [283, 18], [292, 18], [298, 18], [331, 30], [332, 30], [417, 18], [421, 18], [432, 18], [451, 18], [463, 18], [476, 18], [477, 18], [478, 18], [479, 18], [481, 18], [490, 18], [503, 18], [510, 18], [534, 18], [536, 18], [538, 18], [544, 18], [556, 18], [568, 32], [569, 18], [573, 48], [585, 18], [590, 18], [604, 18], [605, 18], [606, 18]], SATec: [[5, 16], [8, 16], [19, 4], [29, 16], [32, 64], [45, 16], [47, 16], [48, 16], [59, 32], [80, 62], [81, 62], [96, 16], [97, 16], [100, 16], [107, 16], [108, 16], [113, 16], [114, 16], [116, 16], [129, 16], [134, 16], [139, 16], [143, 16], [144, 16], [145, 16], [147, 16], [148, 16], [155, 16], [156, 16], [158, 16], [160, 16], [161, 16], [173, 16], [175, 16], [176, 16], [177, 16], [178, 16], [180, 16], [183, 16], [184, 16], [187, 16], [188, 16], [189, 16], [190, 16], [195, 16], [199, 16], [203, 16], [205, 16], [206, 16], [208, 16], [209, 16], [215, 16], [218, 52], [222, 16], [224, 16], [226, 16], [232, 16], [239, 16], [240, 16], [243, 16], [247, 16], [253, 16], [264, 16], [265, 16], [266, 16], [267, 16], [271, 16], [277, 16], [282, 16], [283, 16], [292, 16], [298, 16], [308, 26], [324, 26], [326, 26], [331, 50], [332, 50], [346, 24], [417, 16], [421, 16], [432, 16], [451, 16], [463, 16], [476, 16], [477, 16], [478, 16], [479, 16], [481, 16], [490, 16], [503, 16], [510, 16], [534, 16], [536, 16], [538, 16], [544, 16], [556, 16], [568, 30], [569, 16], [573, 52], [585, 16], [590, 16], [604, 16], [605, 16], [606, 16], [682, 24], [683, 24]] }, "28": { SAPow: [[3, 12], [4, 12], [5, 26], [6, 12], [20, 6], [23, 12], [25, 12], [26, 12], [29, 12], [33, 12], [34, 25], [40, 12], [42, 12], [44, 12], [47, 12], [48, 25], [59, 12], [61, 12], [65, 12], [77, 12], [83, 12], [84, 12], [85, 12], [86, 12], [87, 12], [88, 12], [90, 12], [91, 12], [95, 12], [97, 12], [100, 12], [103, 12], [104, 12], [106, 12], [108, 12], [113, 12], [114, 25], [115, 12], [116, 12], [118, 12], [119, 12], [129, 12], [133, 12], [136, 12], [138, 12], [139, 12], [140, 12], [141, 12], [142, 25], [143, 25], [144, 25], [145, 12], [148, 12], [149, 12], [155, 12], [162, 12], [164, 12], [169, 25], [171, 12], [172, 12], [173, 25], [174, 12], [175, 25], [177, 12], [178, 25], [179, 12], [180, 12], [181, 25], [183, 12], [184, 12], [188, 12], [189, 12], [190, 25], [194, 12], [199, 12], [204, 12], [205, 12], [206, 12], [213, 12], [215, 12], [218, 12], [220, 12], [222, 12], [224, 12], [226, 12], [228, 12], [231, 12], [232, 12], [233, 12], [239, 12], [240, 12], [242, 12], [243, 12], [244, 12], [245, 12], [247, 12], [250, 12], [253, 24], [254, 12], [257, 12], [259, 12], [260, 12], [261, 12], [264, 12], [266, 12], [268, 12], [269, 24], [270, 12], [271, 12], [276, 12], [277, 24], [279, 24], [282, 12], [283, 12], [295, 24], [296, 12], [298, 12], [331, 30], [378, 6], [379, 24], [391, 12], [401, 12], [417, 12], [432, 12], [446, 12], [461, 12], [463, 12], [471, 12], [472, 12], [477, 12], [478, 12], [479, 12], [481, 12], [486, 12], [490, 12], [500, 12], [503, 12], [526, 12], [534, 12], [538, 12], [568, 12], [569, 12], [573, 12], [585, 12], [590, 12], [605, 12], [611, 12], [612, 24], [650, 12]], BCD: [[3, 12], [4, 12], [5, 26], [6, 12], [20, 6], [23, 12], [25, 12], [26, 12], [29, 12], [34, 26], [40, 12], [42, 12], [44, 12], [47, 12], [48, 26], [59, 12], [61, 12], [65, 12], [77, 12], [83, 12], [86, 12], [87, 12], [91, 12], [95, 12], [97, 12], [100, 12], [103, 12], [104, 12], [106, 12], [108, 12], [113, 12], [114, 26], [115, 12], [116, 12], [118, 12], [119, 12], [129, 12], [133, 12], [136, 12], [138, 12], [139, 12], [140, 12], [141, 12], [142, 26], [143, 26], [144, 26], [145, 12], [148, 12], [149, 12], [155, 12], [162, 12], [164, 12], [169, 26], [171, 12], [172, 12], [173, 26], [174, 12], [175, 26], [177, 12], [178, 26], [179, 12], [180, 12], [181, 26], [183, 12], [184, 12], [188, 12], [189, 12], [190, 26], [194, 12], [199, 12], [204, 12], [205, 12], [206, 12], [213, 12], [215, 12], [218, 12], [220, 12], [222, 12], [224, 12], [226, 12], [228, 12], [231, 12], [232, 12], [233, 12], [239, 12], [240, 12], [242, 12], [243, 12], [244, 12], [245, 12], [247, 12], [250, 12], [253, 24], [254, 12], [257, 12], [259, 12], [260, 12], [261, 12], [264, 12], [266, 12], [268, 12], [269, 24], [270, 12], [271, 12], [276, 12], [277, 24], [279, 24], [282, 12], [283, 12], [295, 24], [296, 12], [298, 12], [331, 34], [379, 24], [417, 12], [432, 12], [446, 12], [461, 12], [463, 12], [477, 12], [478, 12], [479, 12], [481, 12], [486, 12], [490, 12], [503, 12], [534, 12], [538, 12], [568, 12], [569, 12], [573, 12], [585, 12], [590, 12], [605, 12], [611, 12], [612, 24], [650, 12], [682, 18], [683, 18], [687, 18], [693, 34], [695, 34]], SATec: [[3, 12], [4, 12], [5, 25], [6, 12], [20, 6], [23, 12], [25, 12], [26, 12], [29, 12], [34, 25], [40, 12], [42, 12], [44, 12], [47, 12], [48, 25], [59, 12], [61, 12], [65, 12], [77, 12], [83, 12], [86, 12], [91, 12], [95, 12], [97, 12], [100, 12], [103, 12], [104, 12], [108, 12], [113, 12], [114, 25], [115, 12], [116, 12], [118, 12], [119, 12], [129, 12], [133, 12], [136, 12], [138, 12], [139, 12], [140, 12], [141, 12], [142, 25], [143, 25], [144, 25], [145, 12], [148, 12], [149, 12], [155, 12], [162, 12], [164, 12], [169, 25], [171, 12], [172, 12], [173, 25], [174, 12], [175, 25], [177, 12], [178, 25], [179, 12], [180, 12], [181, 25], [183, 12], [184, 12], [188, 12], [189, 12], [190, 25], [194, 12], [199, 12], [205, 12], [206, 12], [215, 12], [218, 12], [220, 12], [222, 12], [224, 12], [226, 12], [228, 10], [231, 10], [232, 10], [233, 10], [239, 10], [240, 10], [242, 10], [243, 10], [244, 10], [245, 10], [247, 10], [250, 10], [253, 20], [254, 10], [257, 10], [259, 10], [260, 10], [261, 10], [264, 10], [266, 10], [268, 10], [269, 20], [270, 10], [271, 10], [276, 10], [277, 20], [279, 20], [282, 10], [283, 10], [295, 20], [296, 10], [298, 10], [303, 24], [321, 25], [323, 25], [331, 32], [346, 25], [379, 20], [417, 10], [432, 10], [446, 10], [461, 10], [463, 10], [477, 10], [478, 10], [479, 10], [481, 10], [486, 10], [490, 10], [503, 10], [534, 10], [538, 10], [568, 10], [569, 10], [573, 10], [585, 10], [590, 10], [605, 10], [611, 10], [612, 20], [676, 25], [682, 25], [683, 25], [684, 25], [687, 25], [688, 25], [693, 36], [695, 36]] }, "29": { SAPow: [[2, 44], [6, 44], [9, 150], [10, 44], [19, 10], [25, 44], [27, 44], [30, 44], [31, 46], [35, 46], [38, 46], [39, 46], [41, 46], [46, 46], [47, 46], [48, 46], [59, 46], [65, 46], [74, 46], [89, 46], [94, 20], [111, 20], [130, 90], [238, 20], [333, 60], [381, 2], [396, 20], [408, 20], [409, 20], [422, 88], [436, 88], [437, 20], [439, 20], [458, 20], [473, 20], [482, 20], [485, 88], [487, 20], [509, 20], [516, 88], [521, 20], [533, 20], [542, 20], [557, 20], [563, 88], [618, 20], [637, 20], [659, 20], [707, 20], [712, 20], [713, 20], [714, 20]], BCD: [[2, 50], [6, 50], [9, 178], [10, 50], [19, 12], [25, 50], [27, 50], [30, 50], [31, 50], [41, 50], [46, 50], [47, 50], [48, 50], [59, 50], [65, 50], [89, 50], [94, 22], [102, 22], [111, 22], [130, 100], [238, 22], [333, 66], [381, 2], [396, 22], [408, 22], [409, 22], [422, 96], [436, 96], [437, 22], [439, 22], [444, 96], [458, 22], [473, 22], [482, 22], [485, 96], [487, 22], [516, 96], [521, 12], [533, 12], [542, 22], [557, 22], [563, 96], [618, 12], [637, 22], [659, 12], [712, 12], [714, 2]], SATec: [[2, 46], [6, 46], [9, 150], [10, 46], [19, 4], [25, 46], [27, 46], [30, 46], [31, 46], [41, 46], [46, 46], [47, 46], [48, 46], [59, 46], [65, 46], [102, 20], [130, 90], [238, 20], [301, 64], [313, 64], [314, 64], [333, 64], [336, 64], [345, 64], [349, 64], [381, 2], [422, 88], [436, 80], [444, 84], [485, 80], [516, 80], [563, 80], [676, 32], [677, 32], [681, 64], [682, 64], [690, 32]] }, "30": { SAPow: [[3, 60], [4, 30], [5, 60], [10, 30], [12, 36], [15, 36], [19, 5], [23, 64], [26, 64], [31, 32], [33, 72], [34, 64], [39, 72], [42, 36], [68, 36], [73, 32], [74, 32], [77, 63], [84, 32], [85, 40], [88, 32], [90, 72], [91, 60], [93, 32], [122, 30], [126, 32], [168, 30], [200, 30], [213, 32], [286, 32], [296, 30], [298, 30], [333, 30], [376, 32], [379, 60], [400, 32], [403, 32], [413, 32], [419, 36], [423, 32], [438, 36], [441, 32], [464, 32], [468, 32], [491, 32], [508, 32], [513, 32], [528, 32], [571, 36], [577, 32], [582, 32], [638, 32], [650, 32]], BCD: [[3, 80], [4, 40], [5, 80], [10, 40], [12, 40], [15, 40], [19, 6], [23, 80], [26, 80], [31, 40], [34, 80], [42, 40], [68, 40], [73, 39], [74, 39], [77, 78], [84, 39], [88, 39], [91, 78], [93, 40], [122, 40], [126, 39], [168, 40], [200, 40], [213, 39], [286, 39], [296, 40], [298, 40], [333, 30], [376, 39], [379, 78], [400, 39], [403, 39], [413, 39], [423, 39], [441, 39], [464, 39], [468, 39], [491, 39], [508, 39], [513, 39], [528, 39], [577, 39], [638, 39], [650, 39]], SATec: [[3, 100], [4, 56], [5, 100], [10, 56], [19, 4], [23, 100], [26, 100], [31, 56], [34, 100], [77, 100], [91, 100], [122, 48], [168, 48], [200, 48], [296, 46], [298, 46], [302, 40], [303, 40], [329, 40], [333, 80], [379, 100], [653, 80], [661, 40], [665, 40], [666, 40], [668, 40], [672, 40], [684, 40], [685, 80], [686, 80], [687, 80], [688, 80]] }, "31": { SAPow: [[10, 15], [19, 6], [23, 15], [25, 15], [30, 30], [34, 15], [36, 15], [40, 15], [45, 14], [53, 15], [59, 15], [61, 15], [65, 15], [70, 15], [71, 15], [74, 16], [80, 14], [89, 16], [96, 14], [97, 14], [98, 14], [99, 18], [103, 15], [108, 15], [109, 15], [110, 15], [115, 15], [118, 15], [119, 15], [120, 15], [121, 15], [131, 16], [132, 30], [135, 14], [138, 15], [139, 15], [140, 30], [141, 14], [150, 14], [152, 14], [154, 14], [162, 14], [164, 14], [169, 14], [171, 14], [172, 14], [177, 14], [181, 14], [191, 14], [193, 14], [196, 28], [199, 14], [201, 14], [203, 14], [205, 14], [206, 14], [211, 14], [215, 14], [219, 14], [220, 14], [221, 14], [223, 16], [225, 14], [227, 13], [228, 13], [231, 14], [233, 14], [236, 14], [237, 14], [243, 14], [244, 14], [246, 14], [248, 14], [250, 14], [251, 14], [256, 14], [257, 28], [258, 28], [259, 14], [262, 14], [263, 28], [265, 14], [269, 14], [270, 13], [272, 13], [273, 13], [274, 13], [276, 13], [280, 13], [290, 13], [291, 13], [292, 13], [293, 13], [294, 13], [296, 13], [335, 30], [366, 28], [368, 28], [370, 1], [375, 1], [376, 14], [406, 13], [414, 13], [425, 14], [426, 16], [432, 13], [446, 13], [451, 13], [452, 13], [453, 16], [459, 13], [460, 13], [461, 13], [462, 13], [463, 13], [496, 13], [503, 13], [514, 13], [524, 13], [531, 16], [549, 13], [552, 13], [556, 13], [564, 16], [567, 13], [576, 13], [584, 13], [591, 13], [601, 13], [602, 13], [605, 13], [606, 13], [608, 13], [613, 16], [620, 13], [629, 13], [642, 14], [643, 14]], BCD: [[10, 16], [19, 6], [23, 16], [25, 16], [30, 40], [34, 16], [36, 16], [40, 16], [45, 16], [53, 16], [59, 16], [61, 16], [65, 16], [70, 16], [71, 16], [74, 14], [80, 16], [89, 14], [96, 16], [97, 16], [98, 16], [103, 16], [108, 16], [109, 16], [110, 16], [115, 16], [118, 16], [119, 16], [120, 16], [121, 16], [131, 14], [132, 38], [135, 16], [138, 16], [139, 16], [140, 38], [141, 14], [150, 12], [152, 14], [154, 14], [162, 14], [164, 14], [169, 14], [171, 14], [172, 14], [177, 14], [181, 14], [191, 14], [193, 14], [196, 30], [199, 14], [201, 14], [203, 14], [205, 14], [206, 14], [211, 14], [215, 14], [219, 14], [220, 14], [221, 14], [225, 14], [227, 14], [228, 14], [231, 14], [233, 14], [236, 14], [237, 14], [243, 14], [244, 14], [246, 14], [248, 14], [250, 14], [251, 14], [256, 14], [257, 30], [258, 30], [259, 14], [262, 14], [263, 30], [265, 14], [269, 14], [270, 14], [272, 14], [273, 14], [274, 14], [276, 14], [280, 14], [290, 14], [291, 14], [292, 14], [293, 14], [294, 14], [296, 14], [335, 36], [366, 30], [368, 30], [375, 2], [376, 12], [406, 16], [414, 16], [425, 12], [432, 14], [446, 14], [451, 14], [452, 14], [459, 14], [460, 14], [461, 14], [462, 14], [463, 14], [496, 14], [503, 14], [514, 14], [524, 14], [549, 14], [552, 14], [556, 14], [567, 14], [576, 14], [584, 14], [591, 14], [601, 14], [602, 14], [605, 14], [606, 14], [608, 14], [620, 14], [629, 14], [642, 14], [643, 14]], SATec: [[10, 14], [19, 5], [23, 14], [25, 14], [30, 30], [34, 14], [36, 14], [40, 14], [45, 14], [53, 14], [59, 14], [61, 14], [65, 14], [70, 14], [71, 14], [80, 14], [96, 14], [97, 14], [98, 14], [103, 14], [108, 14], [109, 14], [110, 14], [115, 14], [118, 14], [119, 14], [120, 14], [121, 14], [132, 30], [135, 14], [138, 14], [139, 14], [140, 30], [141, 13], [152, 13], [154, 13], [162, 13], [164, 13], [169, 13], [171, 13], [172, 13], [177, 13], [181, 13], [191, 13], [193, 13], [196, 28], [199, 13], [201, 13], [203, 13], [205, 13], [206, 13], [211, 13], [215, 13], [219, 13], [220, 13], [221, 13], [225, 13], [227, 13], [228, 13], [231, 13], [233, 13], [236, 13], [237, 13], [243, 13], [244, 13], [246, 13], [248, 13], [250, 13], [251, 13], [256, 13], [257, 28], [258, 28], [259, 13], [262, 13], [263, 28], [265, 13], [269, 13], [270, 13], [272, 13], [273, 13], [274, 13], [276, 13], [280, 13], [290, 13], [291, 13], [292, 13], [293, 13], [294, 13], [296, 13], [304, 24], [305, 24], [316, 12], [319, 12], [321, 24], [326, 24], [335, 36], [338, 12], [339, 12], [340, 12], [345, 12], [368, 28], [406, 13], [414, 13], [432, 13], [446, 13], [451, 13], [452, 13], [459, 13], [460, 13], [461, 13], [462, 12], [463, 12], [496, 12], [503, 12], [514, 12], [524, 12], [549, 12], [552, 12], [556, 12], [567, 12], [576, 12], [584, 12], [591, 12], [601, 12], [602, 12], [605, 12], [606, 12], [608, 12], [620, 12], [629, 12], [642, 13], [643, 13], [652, 24], [655, 24], [683, 24], [684, 24], [687, 24], [688, 24]] }, "32": { SAPow: [[2, 32], [6, 32], [10, 32], [12, 16], [15, 16], [21, 8], [25, 32], [27, 32], [30, 32], [31, 32], [33, 16], [35, 48], [38, 60], [39, 32], [41, 50], [43, 16], [46, 32], [47, 32], [48, 32], [59, 32], [65, 32], [74, 32], [78, 16], [79, 16], [89, 32], [90, 16], [93, 16], [99, 16], [100, 16], [107, 16], [110, 16], [118, 16], [120, 16], [127, 16], [138, 16], [147, 16], [156, 16], [160, 16], [161, 16], [166, 16], [172, 16], [182, 16], [185, 16], [195, 16], [214, 16], [223, 16], [224, 16], [225, 16], [226, 16], [231, 16], [236, 16], [239, 16], [250, 16], [256, 16], [262, 16], [266, 16], [267, 16], [280, 16], [290, 16], [293, 16], [294, 16], [376, 16], [391, 18], [401, 18], [407, 18], [426, 18], [427, 2], [445, 44], [447, 26], [453, 18], [465, 16], [467, 18], [471, 18], [474, 44], [493, 26], [495, 12], [500, 18], [507, 26], [515, 26], [522, 16], [531, 16], [546, 44], [559, 44], [561, 44], [564, 18], [565, 12], [571, 16], [572, 32], [583, 26], [594, 16], [613, 12], [622, 12], [624, 12], [627, 16], [645, 12]], BCD: [[2, 40], [6, 40], [10, 40], [12, 20], [15, 20], [21, 6], [25, 40], [27, 40], [30, 40], [31, 40], [33, 20], [39, 40], [41, 58], [43, 20], [46, 40], [47, 40], [48, 40], [59, 40], [65, 40], [74, 40], [78, 18], [79, 18], [89, 38], [90, 18], [93, 18], [99, 18], [100, 18], [107, 18], [110, 18], [118, 18], [120, 18], [127, 18], [138, 18], [147, 18], [156, 18], [160, 18], [161, 18], [166, 18], [172, 18], [182, 18], [185, 18], [195, 18], [214, 18], [223, 18], [224, 18], [225, 18], [226, 18], [231, 18], [236, 18], [239, 18], [250, 18], [256, 18], [262, 18], [266, 18], [267, 18], [280, 18], [290, 18], [293, 18], [294, 18], [376, 18], [445, 54], [447, 32], [465, 18], [474, 54], [493, 32], [495, 10], [507, 32], [515, 32], [522, 16], [531, 16], [546, 54], [559, 54], [561, 54], [565, 12], [571, 16], [572, 32], [583, 32], [594, 16], [622, 12], [624, 10], [627, 16]], SATec: [[2, 32], [6, 32], [10, 32], [12, 12], [15, 12], [21, 4], [25, 32], [27, 32], [30, 32], [31, 32], [33, 12], [41, 48], [43, 12], [46, 32], [47, 32], [48, 32], [59, 32], [65, 32], [74, 32], [78, 12], [89, 32], [93, 12], [100, 12], [107, 12], [110, 12], [118, 12], [120, 12], [127, 12], [138, 12], [147, 12], [156, 12], [160, 12], [161, 12], [166, 12], [172, 12], [182, 12], [185, 12], [195, 12], [214, 12], [224, 12], [225, 12], [226, 12], [231, 12], [236, 12], [239, 12], [250, 12], [256, 12], [262, 12], [266, 12], [267, 12], [280, 12], [290, 12], [293, 12], [294, 12], [302, 24], [308, 24], [310, 24], [314, 24], [315, 24], [324, 24], [328, 24], [336, 24], [337, 24], [343, 24], [344, 24], [345, 24], [349, 48], [376, 12], [445, 40], [447, 24], [474, 40], [493, 24], [495, 10], [507, 24], [515, 24], [546, 40], [559, 40], [561, 40], [565, 10], [583, 24], [622, 10], [624, 10], [653, 24], [656, 48], [661, 24], [665, 24], [666, 24], [668, 24], [672, 24], [679, 24], [682, 24], [683, 24], [684, 24], [685, 24], [686, 24], [687, 24], [688, 24]] }, "33": { SAPow: [[2, 26], [14, 24], [19, 8], [30, 24], [32, 24], [36, 74], [78, 24], [81, 24], [83, 24], [86, 24], [87, 24], [89, 24], [91, 24], [93, 74], [95, 50], [97, 74], [99, 74], [106, 24], [108, 24], [124, 50], [127, 24], [131, 24], [132, 24], [139, 24], [150, 24], [170, 24], [204, 24], [213, 24], [215, 24], [228, 24], [283, 24], [286, 24], [366, 24], [368, 50], [379, 24], [388, 74], [391, 52], [392, 4], [405, 50], [406, 24], [407, 26], [408, 8], [409, 8], [412, 24], [413, 50], [414, 24], [415, 24], [416, 24], [417, 24], [419, 24], [423, 24], [425, 24], [438, 24], [441, 24], [460, 24], [462, 24], [468, 24], [491, 24], [508, 50], [509, 10], [512, 24], [513, 24], [514, 24], [557, 8], [564, 26], [585, 24], [633, 24], [636, 24], [643, 24], [648, 50]], BCD: [[2, 26], [14, 26], [19, 6], [30, 26], [32, 26], [36, 76], [78, 26], [81, 26], [83, 26], [86, 26], [87, 26], [89, 26], [91, 26], [93, 76], [95, 76], [97, 76], [99, 76], [106, 26], [108, 26], [124, 50], [127, 26], [131, 26], [132, 26], [139, 26], [150, 26], [170, 26], [204, 26], [213, 26], [215, 26], [228, 26], [283, 26], [286, 26], [366, 26], [368, 50], [379, 26], [388, 70], [405, 50], [406, 26], [408, 6], [409, 6], [412, 26], [413, 50], [414, 26], [415, 26], [416, 26], [417, 26], [419, 26], [423, 26], [425, 26], [438, 26], [441, 26], [460, 26], [462, 26], [468, 26], [491, 26], [508, 50], [512, 26], [513, 26], [514, 26], [557, 6], [585, 26], [633, 26], [636, 26], [643, 26], [648, 50]], SATec: [[2, 24], [14, 24], [19, 4], [30, 24], [32, 24], [36, 70], [78, 24], [81, 24], [83, 24], [86, 24], [87, 24], [89, 24], [91, 24], [93, 70], [95, 46], [97, 70], [106, 24], [108, 24], [124, 46], [127, 24], [131, 24], [132, 24], [139, 24], [150, 24], [170, 24], [204, 24], [213, 24], [215, 24], [228, 24], [283, 24], [286, 24], [319, 40], [320, 40], [322, 20], [325, 20], [331, 40], [335, 40], [347, 40], [366, 24], [368, 46], [379, 24], [405, 46], [406, 24], [412, 24], [413, 46], [414, 24], [415, 24], [416, 24], [417, 24], [423, 24], [425, 24], [441, 24], [460, 24], [462, 24], [468, 24], [491, 24], [508, 46], [512, 24], [513, 24], [514, 24], [557, 4], [585, 24], [633, 24], [636, 24], [643, 24], [648, 46], [658, 40], [660, 40], [684, 20], [685, 20], [688, 20]] }, "34": { SAPow: [[6, 44], [13, 22], [20, 8], [25, 21], [26, 21], [27, 21], [31, 21], [32, 21], [36, 21], [41, 21], [43, 21], [44, 21], [46, 21], [48, 21], [49, 21], [54, 21], [55, 21], [70, 21], [71, 21], [77, 21], [81, 21], [83, 67], [84, 67], [85, 67], [86, 67], [87, 67], [88, 67], [95, 43], [103, 21], [115, 21], [119, 21], [121, 21], [125, 21], [136, 42], [149, 42], [162, 20], [164, 20], [166, 20], [168, 20], [169, 20], [170, 20], [171, 20], [173, 20], [175, 20], [178, 20], [181, 20], [186, 20], [193, 20], [194, 42], [204, 20], [230, 20], [233, 42], [255, 20], [269, 20], [277, 20], [279, 20], [295, 20], [379, 42], [390, 4], [391, 36], [401, 36], [412, 20], [415, 20], [416, 20], [459, 20], [462, 20], [466, 20], [471, 36], [472, 24], [500, 36], [511, 20], [512, 20], [526, 24], [597, 20], [608, 20], [636, 20], [650, 20]], BCD: [[6, 46], [13, 26], [20, 6], [25, 26], [26, 26], [27, 26], [31, 26], [32, 26], [36, 26], [41, 26], [43, 26], [44, 26], [46, 26], [48, 26], [49, 26], [54, 26], [55, 26], [70, 26], [71, 26], [77, 26], [81, 26], [83, 67], [84, 67], [85, 67], [86, 67], [87, 67], [88, 67], [95, 46], [103, 26], [115, 26], [119, 26], [121, 26], [125, 26], [136, 42], [149, 42], [162, 21], [164, 21], [166, 21], [168, 21], [169, 21], [170, 21], [171, 21], [173, 21], [175, 21], [178, 21], [181, 21], [186, 21], [193, 21], [194, 42], [204, 21], [230, 21], [233, 42], [255, 21], [269, 21], [277, 21], [279, 21], [295, 21], [379, 42], [412, 21], [415, 21], [416, 21], [459, 21], [462, 21], [466, 21], [472, 21], [511, 21], [512, 21], [526, 21], [597, 21], [608, 21], [636, 21], [650, 21]], SATec: [[6, 42], [13, 21], [20, 4], [25, 21], [26, 21], [27, 21], [31, 21], [32, 21], [36, 21], [41, 21], [43, 21], [44, 21], [46, 21], [48, 21], [49, 21], [54, 21], [55, 21], [70, 21], [71, 21], [77, 21], [81, 21], [83, 67], [84, 67], [86, 67], [87, 67], [88, 67], [95, 43], [103, 21], [115, 21], [119, 21], [121, 21], [125, 21], [136, 42], [149, 42], [162, 20], [164, 20], [166, 20], [168, 20], [169, 20], [170, 20], [171, 20], [173, 20], [175, 20], [178, 20], [181, 20], [186, 20], [193, 20], [194, 42], [204, 20], [230, 20], [233, 42], [255, 20], [269, 20], [277, 20], [279, 20], [295, 20], [303, 20], [304, 20], [321, 20], [325, 20], [335, 36], [379, 42], [412, 20], [415, 20], [416, 20], [459, 20], [462, 20], [466, 20], [511, 20], [512, 20], [597, 20], [608, 20], [636, 20], [650, 20], [655, 18], [683, 20], [684, 20], [685, 20], [686, 20], [688, 36], [690, 20]] }, "35": { SAPow: [[2, 22], [19, 6], [20, 4], [21, 4], [30, 22], [34, 22], [35, 4], [36, 22], [38, 28], [42, 22], [44, 22], [74, 22], [79, 24], [90, 24], [96, 22], [97, 22], [98, 22], [99, 48], [104, 22], [106, 22], [108, 22], [114, 22], [115, 22], [129, 22], [132, 22], [135, 22], [139, 22], [142, 22], [143, 22], [144, 22], [145, 22], [154, 22], [174, 20], [179, 20], [183, 20], [184, 20], [190, 20], [203, 20], [213, 20], [215, 20], [220, 20], [223, 24], [228, 22], [237, 22], [244, 22], [253, 22], [257, 22], [259, 22], [263, 22], [268, 22], [366, 22], [368, 22], [370, 4], [371, 4], [372, 4], [373, 4], [385, 4], [386, 4], [390, 4], [391, 20], [401, 20], [407, 20], [426, 48], [427, 4], [442, 4], [453, 46], [455, 48], [457, 48], [465, 26], [467, 20], [470, 24], [471, 20], [500, 20], [505, 46], [509, 4], [518, 12], [522, 26], [525, 12], [529, 12], [531, 46], [532, 24], [564, 48], [571, 26], [572, 26], [593, 12], [594, 26], [599, 46], [613, 20], [623, 24], [627, 26], [631, 24], [632, 12], [634, 24], [645, 4], [646, 46], [707, 4], [713, 4], [714, 4]], BCD: [[2, 26], [19, 6], [30, 26], [34, 26], [36, 26], [42, 26], [44, 28], [74, 28], [79, 24], [90, 24], [96, 28], [97, 28], [98, 28], [99, 48], [104, 28], [106, 28], [108, 28], [114, 28], [115, 28], [129, 28], [132, 28], [135, 28], [139, 28], [142, 28], [143, 28], [144, 28], [145, 28], [154, 28], [174, 28], [179, 28], [183, 28], [184, 28], [190, 28], [203, 28], [213, 28], [215, 28], [220, 28], [223, 20], [228, 28], [237, 28], [244, 28], [253, 28], [257, 28], [259, 28], [263, 28], [268, 28], [366, 28], [368, 28], [455, 64], [457, 64], [465, 24], [470, 32], [505, 64], [518, 10], [522, 24], [525, 16], [529, 10], [531, 44], [532, 32], [571, 24], [572, 24], [593, 16], [594, 24], [599, 64], [623, 28], [627, 24], [631, 32], [632, 16], [634, 32], [646, 64]], SATec: [[2, 26], [19, 4], [30, 26], [34, 26], [36, 26], [42, 26], [44, 26], [74, 26], [96, 26], [97, 26], [98, 26], [104, 26], [106, 26], [108, 26], [114, 26], [115, 26], [129, 26], [132, 26], [135, 26], [139, 26], [142, 26], [143, 26], [144, 26], [145, 26], [154, 26], [174, 24], [179, 24], [183, 24], [184, 24], [190, 24], [203, 24], [213, 24], [215, 24], [220, 24], [228, 24], [237, 24], [244, 22], [253, 22], [257, 22], [259, 22], [263, 22], [268, 22], [303, 24], [313, 24], [315, 24], [320, 1], [321, 24], [322, 24], [323, 24], [331, 48], [336, 48], [337, 20], [342, 1], [343, 24], [344, 24], [345, 24], [347, 1], [366, 22], [368, 22], [455, 46], [457, 46], [470, 24], [505, 46], [525, 10], [532, 24], [593, 10], [599, 46], [623, 24], [631, 24], [632, 10], [634, 24], [646, 46], [657, 2], [661, 2], [665, 24], [672, 1], [676, 24], [682, 24], [683, 24], [684, 24], [686, 20], [687, 24], [688, 24], [690, 24], [693, 24], [695, 24]] }, "36": { SAPow: [[1, 26], [6, 24], [20, 6], [25, 24], [38, 26], [48, 22], [79, 24], [83, 22], [84, 22], [85, 22], [86, 22], [87, 22], [88, 22], [90, 24], [95, 22], [99, 24], [103, 22], [119, 22], [136, 22], [137, 22], [148, 22], [149, 22], [162, 22], [164, 22], [169, 22], [171, 22], [173, 22], [175, 22], [178, 22], [181, 22], [194, 22], [204, 22], [222, 22], [223, 24], [232, 22], [233, 22], [240, 22], [242, 22], [245, 22], [254, 22], [261, 22], [269, 22], [271, 22], [277, 22], [279, 22], [295, 22], [371, 2], [379, 22], [391, 48], [401, 48], [407, 26], [424, 16], [426, 26], [449, 10], [453, 26], [465, 24], [467, 26], [471, 48], [472, 24], [497, 26], [500, 48], [522, 24], [523, 26], [526, 24], [531, 24], [535, 26], [539, 44], [551, 26], [553, 44], [560, 44], [564, 26], [571, 24], [572, 24], [574, 44], [594, 24], [600, 44], [613, 26], [619, 16], [627, 24], [639, 14], [641, 14], [647, 26], [650, 24]], BCD: [[6, 32], [20, 6], [25, 32], [48, 32], [79, 24], [83, 32], [84, 32], [85, 22], [86, 32], [87, 32], [88, 32], [90, 22], [95, 32], [99, 24], [103, 32], [119, 32], [136, 32], [137, 32], [148, 32], [149, 32], [162, 32], [164, 32], [169, 32], [171, 32], [173, 32], [175, 32], [178, 32], [181, 28], [194, 28], [204, 28], [222, 28], [223, 24], [232, 28], [233, 28], [240, 28], [242, 28], [245, 28], [254, 28], [261, 28], [269, 28], [271, 28], [277, 28], [279, 28], [295, 28], [379, 28], [424, 12], [449, 12], [465, 24], [472, 24], [497, 32], [522, 24], [523, 32], [526, 24], [531, 24], [535, 32], [539, 54], [551, 32], [553, 54], [560, 54], [571, 24], [572, 24], [574, 54], [594, 24], [600, 54], [619, 12], [627, 24], [639, 16], [641, 16], [647, 32], [650, 32]], SATec: [[6, 16], [20, 2], [25, 16], [48, 12], [83, 20], [84, 20], [86, 20], [87, 20], [88, 20], [95, 20], [103, 16], [119, 16], [136, 20], [137, 16], [148, 16], [149, 20], [162, 20], [164, 20], [169, 20], [171, 20], [173, 16], [175, 18], [178, 20], [181, 20], [194, 20], [204, 20], [222, 20], [232, 20], [233, 20], [240, 20], [242, 20], [245, 20], [254, 20], [261, 20], [269, 20], [271, 20], [277, 20], [279, 20], [295, 20], [302, 25], [303, 25], [308, 25], [311, 25], [314, 25], [315, 25], [324, 25], [328, 25], [329, 25], [336, 25], [337, 25], [343, 25], [344, 25], [345, 25], [349, 25], [379, 20], [449, 8], [497, 24], [523, 24], [535, 24], [539, 40], [551, 24], [553, 40], [560, 40], [574, 40], [600, 40], [639, 10], [641, 10], [647, 24], [650, 20], [653, 25], [656, 24], [661, 48], [665, 24], [666, 8], [668, 24], [671, 8], [672, 24], [673, 8], [674, 8], [675, 16], [676, 8], [677, 8], [678, 8], [679, 24], [680, 8], [684, 24], [685, 48], [686, 48], [687, 48], [688, 48], [691, 8], [692, 8], [693, 8], [694, 8], [695, 8], [697, 8], [698, 8], [699, 8], [700, 8]] }, "37": { SAPow: [[3, 22], [4, 22], [10, 22], [11, 26], [13, 22], [14, 22], [15, 22], [19, 8], [23, 22], [26, 24], [27, 24], [29, 24], [31, 24], [33, 26], [39, 58], [40, 56], [42, 70], [44, 46], [46, 22], [47, 22], [61, 22], [65, 22], [68, 22], [79, 24], [85, 24], [90, 24], [91, 22], [99, 24], [113, 22], [121, 22], [125, 22], [155, 22], [168, 22], [186, 22], [188, 22], [189, 22], [200, 22], [201, 22], [219, 22], [246, 22], [248, 22], [255, 22], [272, 22], [282, 22], [296, 22], [298, 22], [376, 22], [385, 4], [388, 24], [403, 22], [419, 24], [423, 22], [438, 24], [443, 24], [464, 22], [465, 24], [466, 22], [467, 26], [468, 22], [472, 24], [481, 22], [483, 48], [491, 22], [496, 22], [522, 24], [526, 24], [528, 46], [531, 24], [538, 22], [552, 22], [571, 24], [572, 24], [575, 48], [577, 46], [582, 24], [594, 24], [597, 22], [627, 24], [629, 22], [636, 22], [642, 22]], BCD: [[3, 26], [4, 26], [10, 26], [11, 24], [13, 26], [14, 26], [15, 26], [19, 6], [23, 26], [26, 26], [27, 26], [29, 26], [31, 26], [33, 24], [39, 56], [40, 58], [42, 72], [44, 48], [46, 24], [47, 24], [61, 24], [65, 24], [68, 24], [79, 22], [85, 22], [90, 22], [91, 24], [99, 22], [113, 24], [121, 24], [125, 24], [155, 24], [168, 24], [186, 24], [188, 24], [189, 24], [200, 24], [201, 24], [219, 24], [246, 24], [248, 22], [255, 22], [272, 22], [282, 22], [296, 22], [298, 22], [376, 22], [388, 22], [403, 22], [419, 22], [423, 22], [438, 22], [443, 22], [464, 22], [465, 22], [466, 22], [468, 22], [472, 22], [481, 22], [483, 46], [491, 22], [496, 22], [522, 22], [526, 22], [528, 46], [531, 22], [538, 22], [552, 22], [571, 22], [572, 22], [575, 46], [577, 46], [582, 22], [594, 22], [597, 22], [627, 22], [629, 22], [636, 22], [642, 22]], SATec: [[3, 22], [4, 22], [10, 22], [13, 22], [14, 22], [15, 22], [19, 4], [23, 22], [26, 22], [27, 22], [29, 22], [31, 22], [40, 52], [42, 70], [44, 46], [46, 20], [47, 20], [61, 20], [65, 20], [68, 20], [91, 20], [113, 20], [121, 20], [125, 20], [155, 20], [168, 20], [186, 20], [188, 20], [189, 20], [200, 20], [201, 20], [219, 20], [246, 20], [248, 20], [255, 20], [272, 20], [282, 20], [296, 22], [298, 22], [315, 24], [316, 24], [325, 24], [329, 48], [330, 48], [334, 48], [347, 24], [376, 22], [403, 22], [423, 22], [464, 22], [466, 22], [468, 22], [481, 22], [491, 22], [496, 22], [528, 46], [538, 22], [552, 22], [577, 46], [597, 22], [629, 22], [636, 22], [642, 22], [652, 24], [657, 48], [659, 8], [661, 24], [665, 24], [666, 24], [668, 48], [672, 24], [676, 24], [677, 24], [685, 48], [686, 48], [687, 24], [690, 24], [693, 24], [695, 24], [699, 24]] }, "38": { SAPow: [[4, 30], [10, 30], [20, 6], [31, 30], [38, 34], [39, 34], [70, 30], [71, 32], [79, 34], [89, 32], [90, 34], [99, 34], [131, 32], [140, 32], [150, 32], [168, 32], [177, 32], [193, 32], [196, 32], [199, 32], [200, 32], [205, 30], [206, 30], [223, 66], [230, 30], [243, 30], [247, 30], [251, 30], [258, 30], [270, 30], [296, 30], [298, 30], [373, 4], [391, 32], [401, 32], [407, 32], [426, 32], [430, 48], [431, 48], [434, 12], [440, 30], [453, 32], [465, 32], [467, 32], [471, 32], [494, 12], [500, 32], [519, 12], [520, 14], [522, 32], [530, 48], [531, 32], [550, 48], [564, 32], [571, 66], [572, 32], [594, 32], [596, 30], [613, 32], [615, 48], [617, 12], [625, 30], [626, 30], [627, 32], [649, 30]], BCD: [[4, 48], [10, 48], [20, 6], [31, 48], [39, 34], [70, 48], [71, 48], [79, 34], [89, 48], [90, 34], [99, 34], [131, 48], [140, 48], [150, 48], [168, 48], [177, 40], [193, 40], [196, 40], [199, 40], [200, 40], [205, 38], [206, 38], [223, 66], [230, 38], [243, 38], [247, 38], [251, 38], [258, 38], [270, 38], [296, 38], [298, 38], [430, 58], [431, 58], [434, 14], [440, 32], [465, 32], [494, 14], [519, 14], [520, 14], [522, 32], [530, 58], [531, 32], [550, 58], [571, 66], [572, 32], [594, 32], [596, 35], [615, 48], [617, 14], [625, 35], [626, 35], [627, 32], [649, 35]], SATec: [[4, 30], [10, 30], [20, 4], [31, 30], [70, 30], [71, 30], [89, 32], [131, 32], [140, 32], [150, 32], [168, 32], [177, 32], [193, 32], [196, 32], [199, 32], [200, 32], [205, 30], [206, 30], [230, 30], [243, 30], [247, 30], [251, 30], [258, 30], [270, 30], [296, 30], [298, 30], [307, 30], [311, 30], [315, 30], [316, 60], [317, 60], [319, 30], [321, 30], [322, 30], [328, 30], [331, 30], [334, 30], [340, 30], [341, 30], [342, 30], [347, 60], [349, 30], [350, 30], [430, 42], [431, 42], [434, 10], [440, 24], [494, 10], [519, 10], [530, 42], [550, 42], [596, 24], [615, 42], [617, 10], [625, 24], [626, 24], [649, 24], [656, 25], [659, 8], [661, 25], [663, 48], [664, 25], [665, 25], [672, 25], [676, 24], [685, 25], [686, 25], [687, 25], [688, 24]] }, "39": { SAPow: [[4, 14], [9, 14], [20, 6], [23, 14], [24, 14], [30, 28], [34, 14], [40, 14], [45, 14], [47, 14], [53, 14], [59, 14], [61, 14], [65, 14], [96, 14], [97, 14], [98, 14], [103, 14], [108, 14], [109, 14], [110, 14], [118, 14], [119, 14], [120, 14], [132, 28], [133, 14], [135, 14], [138, 14], [139, 14], [140, 26], [141, 14], [142, 14], [152, 14], [154, 14], [155, 14], [162, 14], [167, 14], [169, 14], [171, 14], [172, 13], [177, 28], [178, 13], [180, 13], [181, 13], [190, 13], [191, 13], [196, 28], [197, 13], [199, 13], [201, 13], [203, 13], [205, 13], [206, 13], [211, 13], [215, 28], [219, 13], [221, 13], [225, 13], [227, 13], [228, 28], [231, 13], [236, 13], [237, 13], [243, 13], [244, 28], [246, 13], [248, 13], [250, 13], [251, 13], [253, 13], [256, 13], [257, 28], [258, 28], [260, 13], [262, 13], [263, 28], [264, 13], [265, 13], [269, 13], [270, 28], [272, 13], [273, 13], [274, 13], [276, 13], [279, 13], [282, 13], [283, 13], [289, 13], [290, 13], [292, 13], [293, 13], [294, 13], [295, 13], [296, 13], [298, 13], [335, 36], [393, 13], [394, 12], [398, 13], [414, 13], [432, 28], [444, 13], [446, 28], [451, 13], [452, 13], [461, 26], [463, 13], [478, 13], [484, 13], [496, 13], [503, 13], [516, 13], [524, 13], [548, 13], [549, 13], [552, 13], [556, 13], [558, 13], [567, 14], [568, 13], [573, 13], [576, 14], [584, 14], [585, 13], [588, 12], [591, 13], [592, 12], [601, 13], [602, 13], [605, 13], [606, 13], [612, 13], [620, 14], [629, 14], [642, 14], [652, 18]], BCD: [[4, 18], [9, 18], [20, 8], [24, 18], [40, 18], [45, 18], [47, 18], [59, 18], [61, 18], [65, 18], [96, 18], [97, 18], [98, 18], [108, 18], [118, 18], [133, 18], [135, 18], [138, 18], [139, 18], [140, 36], [141, 18], [142, 18], [152, 18], [154, 18], [155, 18], [162, 18], [167, 18], [169, 18], [172, 18], [177, 24], [178, 18], [180, 18], [181, 18], [190, 18], [191, 18], [197, 18], [199, 18], [203, 18], [205, 18], [206, 18], [211, 18], [215, 36], [219, 18], [227, 18], [228, 36], [231, 18], [237, 18], [243, 18], [244, 36], [250, 18], [253, 18], [257, 36], [260, 18], [262, 18], [263, 36], [264, 18], [265, 18], [269, 18], [270, 36], [276, 18], [279, 18], [282, 18], [283, 18], [289, 18], [292, 18], [295, 18], [296, 18], [298, 18], [304, 24], [335, 48], [393, 16], [394, 16], [398, 18], [432, 36], [444, 18], [446, 36], [451, 18], [452, 18], [461, 36], [463, 18], [478, 18], [484, 18], [503, 18], [516, 18], [524, 18], [548, 18], [549, 18], [556, 18], [558, 18], [568, 18], [573, 18], [585, 18], [588, 16], [591, 18], [592, 16], [602, 18], [605, 18], [606, 18], [612, 18], [629, 18], [642, 18], [652, 26]], SATec: [[4, 15], [9, 15], [20, 4], [24, 15], [45, 15], [47, 15], [96, 15], [97, 15], [98, 17], [108, 17], [133, 17], [135, 17], [139, 17], [140, 20], [142, 17], [152, 17], [154, 17], [155, 17], [167, 17], [177, 26], [178, 16], [180, 16], [190, 16], [191, 16], [197, 16], [199, 16], [203, 16], [205, 16], [206, 16], [211, 16], [215, 26], [227, 16], [228, 26], [237, 16], [243, 16], [244, 26], [253, 16], [260, 16], [264, 16], [265, 16], [270, 26], [279, 16], [282, 16], [283, 16], [289, 16], [290, 16], [292, 16], [295, 16], [298, 16], [304, 32], [306, 32], [317, 32], [319, 32], [321, 32], [326, 32], [331, 32], [334, 32], [335, 48], [336, 32], [338, 32], [339, 32], [340, 32], [345, 32], [350, 32], [393, 16], [394, 12], [398, 16], [432, 26], [444, 16], [446, 26], [451, 16], [452, 16], [461, 26], [463, 16], [478, 16], [484, 16], [503, 16], [516, 16], [524, 16], [548, 16], [549, 16], [556, 16], [558, 16], [568, 16], [573, 16], [585, 16], [588, 12], [591, 16], [592, 12], [602, 16], [605, 16], [606, 16], [612, 16], [652, 26], [655, 23], [683, 32], [684, 32], [687, 32], [688, 32], [690, 32], [693, 32]] }, "40": { SAPow: [[97, 2048]], BCD: [[97, 2048]], SATec: [[97, 2048]] }, "41": { SAPow: [[168, 320], [138, 260], [299, 240], [561, 220], [603, 160], [122, 140], [200, 180], [280, 180], [282, 160], [189, 188]], BCD: [[122, 128], [138, 128], [168, 128], [189, 128], [200, 128], [299, 128], [301, 128], [315, 128], [323, 128], [333, 128], [337, 128], [339, 128], [346, 128], [348, 128], [561, 128], [603, 128]], SATec: [[301, 168], [315, 168], [323, 168], [332, 168], [333, 168], [337, 168], [339, 168], [346, 168], [348, 168], [168, 168], [299, 168], [603, 200]] } };

// src/data/index.ts
var cards = cards_default;
var duelists = duelists_default;
var rituals = rituals_default;
var equipTargets = equips_default;
var pools = decks_default.pools;
var starter = decks_default.starter;
var dropPools = drops_default;
var cardById = new Map(cards.map((c) => [c.id, c]));
var fusionMap = new Map(
  fusions_default.map(([a, b, r]) => [a * 1024 + b, r])
);
var equipSets = new Map(
  Object.entries(equipTargets).map(([id, targets]) => [Number(id), new Set(targets)])
);
var ritualById = new Map(rituals.map((r) => [r.id, r]));
var duelistById = new Map(duelists.map((d) => [d.id, d]));
var db = {
  cards,
  duelists,
  rituals,
  starterDeck: { name: starter.name, cards: starter.cards },
  getCard(id) {
    const c = cardById.get(id);
    if (!c) throw new Error(`Carta inexistente: ${id}`);
    return c;
  },
  /** Versão segura de getCard: devolve undefined para ids ocultos (0) ou desconhecidos. Use na interface. */
  findCard(id) {
    if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) return void 0;
    return cardById.get(id);
  },
  getDuelist(id) {
    const d = duelistById.get(id);
    if (!d) throw new Error(`Duelista inexistente: ${id}`);
    return d;
  },
  /** Pool de deck do duelista (probabilidades somam 2048). */
  getDeckPool(duelistId) {
    const p = pools[String(duelistId)];
    if (!p) throw new Error(`Duelista sem pool de deck: ${duelistId}`);
    return p;
  },
  /** Pool oficial de recompensa do duelista (S/A POW, B/C/D ou S/A TEC). */
  getDropPool(duelistId, kind) {
    const p = dropPools[String(duelistId)]?.[kind];
    if (!p) throw new Error(`Duelista sem pool de drop ${kind}: ${duelistId}`);
    return p;
  },
  getDropPools(duelistId) {
    const p = dropPools[String(duelistId)];
    if (!p) throw new Error(`Duelista sem pools de drop: ${duelistId}`);
    return p;
  },
  /** Resultado de fundir a com b nesta ordem (sem tentar a ordem inversa). */
  fusionExact(a, b) {
    return fusionMap.get(a * 1024 + b) ?? null;
  },
  /** `monsterId` aceita o equip `equipId`? */
  canEquip(monsterId, equipId) {
    return equipSets.get(equipId)?.has(monsterId) ?? false;
  },
  getRitual(ritualCardId) {
    return ritualById.get(ritualCardId) ?? null;
  }
};

// src/engine/cardEffects.ts
var SWORDS_CARD_ID = 348;
var SWORDS_TURNS = 3;
var MAGIC_EFFECTS = {
  320: { kind: "stop-defense" },
  329: { kind: "destroy-type", types: ["Dragon"], side: "opponent" },
  330: { kind: "terrain", terrain: "forest" },
  331: { kind: "terrain", terrain: "wasteland" },
  332: { kind: "terrain", terrain: "mountain" },
  333: { kind: "terrain", terrain: "sogen" },
  334: { kind: "terrain", terrain: "umi" },
  335: { kind: "terrain", terrain: "yami" },
  336: { kind: "dark-hole" },
  337: { kind: "raigeki" },
  338: { kind: "heal", amount: 200 },
  339: { kind: "heal", amount: 500 },
  340: { kind: "heal", amount: 1e3 },
  341: { kind: "heal", amount: 2e3 },
  342: { kind: "heal", amount: 5e3 },
  343: { kind: "damage", amount: 50 },
  344: { kind: "damage", amount: 100 },
  345: { kind: "damage", amount: 200 },
  346: { kind: "damage", amount: 500 },
  347: { kind: "damage", amount: 1e3 },
  348: { kind: "swords" },
  350: { kind: "reveal-all" },
  653: { kind: "destroy-type", types: ["Warrior"], side: "opponent" },
  655: { kind: "cursebreaker" },
  // "Eliminates all Zombie creatures": o texto não diz "opponent", então vale para os dois lados.
  656: { kind: "destroy-type", types: ["Zombie"], side: "both" },
  660: { kind: "destroy-type", types: ["Machine"], side: "opponent" },
  661: { kind: "destroy-atk-min", min: 1500 },
  662: { kind: "destroy-type", types: ["Insect"], side: "opponent" },
  663: { kind: "destroy-type", types: ["Rock"], side: "opponent" },
  664: { kind: "destroy-type", types: ["Fish"], side: "opponent" },
  669: { kind: "shadow-spell" },
  672: { kind: "feather-duster" }
};
var LEVEL_POINTS = 500;
var EQUIP_LEVELS = { 657: 2 };
var DEFAULT_EQUIP_LEVELS = 1;
var TRAP_EFFECTS = {
  681: { kind: "destroy-attacker", maxAtk: 500 },
  682: { kind: "destroy-attacker", maxAtk: 1e3 },
  683: { kind: "destroy-attacker", maxAtk: 1500 },
  684: { kind: "destroy-attacker", maxAtk: 2e3 },
  685: { kind: "destroy-attacker", maxAtk: 3e3 },
  686: { kind: "destroy-attacker" },
  687: { kind: "reflect-damage" },
  688: { kind: "reverse-heal" },
  689: { kind: "reverse-equip" },
  690: { kind: "cancel-attack" }
};
var REVERSE_TRAP_ID = 689;
var UNSUPPORTED = {
  318: "Elegant Egotist: cria c\xF3pias de Harpie Lady (efeito especial)",
  349: "Spellbinding Circle: o texto n\xE3o informa a redu\xE7\xE3o",
  651: "Kunai with Chain: efeito combinado de duas cartas",
  652: "Magical Labyrinth: efeito espec\xEDfico do Labyrinth Wall",
  654: "Salamandra: efeito espec\xEDfico",
  658: "Metalmorph: converte o tipo do monstro",
  668: "Bright Castle: b\xF4nus global sem valor documentado"
};
function isSupported(card) {
  switch (card.kind) {
    case "monster":
      return true;
    case "magic":
      return card.id in MAGIC_EFFECTS;
    case "equip":
      return !(card.id in UNSUPPORTED);
    case "ritual": {
      const r = db.getRitual(card.id);
      return r !== null;
    }
    case "trap":
      return card.id in TRAP_EFFECTS;
  }
}
function equipLevelsOf(equipId) {
  return EQUIP_LEVELS[equipId] ?? DEFAULT_EQUIP_LEVELS;
}
var EXODIA_PIECES = [17, 18, 19, 20, 21];
var TERRAIN_TYPES = {
  forest: { boost: ["Beast-Warrior", "Insect", "Plant", "Beast"], penalty: [] },
  wasteland: { boost: ["Zombie", "Dinosaur", "Rock"], penalty: [] },
  mountain: { boost: ["Dragon", "Winged Beast", "Thunder"], penalty: [] },
  sogen: { boost: ["Warrior", "Beast-Warrior"], penalty: [] },
  umi: { boost: ["Aqua", "Thunder"], penalty: ["Machine", "Pyro"] },
  yami: { boost: ["Spellcaster", "Fiend"], penalty: ["Fairy"] }
};
var TERRAIN_POINTS = 500;

// src/types/field.ts
var MONSTER_SLOTS = 5;
var SPELL_SLOTS = 5;

// src/engine/fieldEngine.ts
function terrainModifier(terrain, monsterType) {
  if (!terrain) return 0;
  const t = TERRAIN_TYPES[terrain];
  if (t.boost.includes(monsterType)) return TERRAIN_POINTS;
  if (t.penalty.includes(monsterType)) return -TERRAIN_POINTS;
  return 0;
}
function effectiveStats(m, terrain) {
  const card = db.getCard(m.cardId);
  const bonus = (m.equipLevels - m.curseLevels) * LEVEL_POINTS + terrainModifier(terrain, card.type);
  return { atk: Math.max(0, card.atk + bonus), def: Math.max(0, card.def + bonus) };
}
function firstFreeSlot(zone) {
  return zone.findIndex((s) => s === null);
}
function newPlayerZones() {
  return {
    monsters: Array(MONSTER_SLOTS).fill(null),
    spells: Array(SPELL_SLOTS).fill(null)
  };
}
function destroyMonsterAt(state, who, slot) {
  const p = state.players[who];
  const m = p.monsters[slot];
  if (!m) return null;
  p.monsters[slot] = null;
  p.graveyard.push(m.cardId, ...m.equipCardIds);
  return m.cardId;
}

// src/engine/guardianStars.ts
var STRONG_AGAINST = {
  Sun: "Moon",
  Moon: "Venus",
  Venus: "Mercury",
  Mercury: "Sun",
  Mars: "Jupiter",
  Jupiter: "Saturn",
  Saturn: "Uranus",
  Uranus: "Pluto",
  Pluto: "Neptune",
  Neptune: "Mars"
};
var STAR_BONUS = 500;
var isStrongAgainst = (a, b) => STRONG_AGAINST[a] === b;
function starAdvantage(attacker, defender) {
  if (isStrongAgainst(attacker, defender)) return "attacker";
  if (isStrongAgainst(defender, attacker)) return "defender";
  return null;
}

// src/engine/battleRules.ts
function resolveBattle(attacker, defender, terrain) {
  const a = effectiveStats(attacker, terrain);
  const d = effectiveStats(defender, terrain);
  const starWinner = starAdvantage(attacker.star, defender.star);
  if (starWinner === "attacker") a.atk += STAR_BONUS;
  if (starWinner === "defender") {
    d.atk += STAR_BONUS;
    d.def += STAR_BONUS;
  }
  const out = {
    attackerValue: a.atk,
    defenderValue: 0,
    starWinner,
    attackerDestroyed: false,
    defenderDestroyed: false,
    damageToAttacker: 0,
    damageToDefender: 0
  };
  if (defender.position === "attack") {
    out.defenderValue = d.atk;
    const diff = a.atk - d.atk;
    if (diff > 0) {
      out.defenderDestroyed = true;
      out.damageToDefender = diff;
    } else if (diff < 0) {
      out.attackerDestroyed = true;
      out.damageToAttacker = -diff;
    } else {
      out.attackerDestroyed = true;
      out.defenderDestroyed = true;
    }
  } else {
    out.defenderValue = d.def;
    if (a.atk > d.def) {
      out.defenderDestroyed = true;
    } else {
      out.damageToAttacker = d.def - a.atk;
    }
  }
  return out;
}
function directAttackDamage(attacker, terrain) {
  return effectiveStats(attacker, terrain).atk;
}

// src/utils/random.ts
function createRng(seed, delta = 0) {
  return { seed: seed | 0, delta };
}
function rand(rng) {
  rng.delta++;
  rng.seed = Math.imul(1103515245, rng.seed) + 12345 | 0;
  return rng.seed >>> 16 & 32767;
}

// src/utils/shuffle.ts
function shuffleDeck(cards2, rng) {
  if (cards2.length !== 40) throw new Error(`O embaralhamento original exige 40 cartas (recebeu ${cards2.length})`);
  const out = [...cards2];
  for (let i = 0; i < 160; i++) {
    const x = rand(rng) % 40;
    const y = rand(rng) % 40;
    const holder = out[x];
    out[x] = out[y];
    out[y] = holder;
  }
  return out;
}

// src/engine/deckManager.ts
var DECK_SIZE = 40;
var MAX_COPIES = 3;
function createDuelistDeck(duelistId, rng) {
  const pool = db.getDeckPool(duelistId);
  const deck = [];
  const counts = /* @__PURE__ */ new Map();
  while (deck.length < DECK_SIZE) {
    let r = rand(rng) % 2048;
    let dropped = null;
    for (const [cardId, prob] of pool) {
      r -= prob;
      if (r < 0) {
        dropped = cardId;
        break;
      }
    }
    if (dropped === null || dropped === 721 || dropped === 722) continue;
    const n = counts.get(dropped) ?? 0;
    if (n < MAX_COPIES) {
      counts.set(dropped, n + 1);
      deck.push(dropped);
    }
  }
  return deck;
}
function validateDeck(cardIds, opts = {}) {
  const errors = [];
  if (cardIds.length !== DECK_SIZE) errors.push(`O deck tem ${cardIds.length} cartas (esperado ${DECK_SIZE})`);
  const counts = /* @__PURE__ */ new Map();
  for (const id of cardIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  for (const [id, n] of counts) {
    const card = db.getCard(id);
    if (n > MAX_COPIES) errors.push(`${card.name}: ${n} c\xF3pias (m\xE1x. ${MAX_COPIES})`);
    if (opts.requireSupported && !isSupported(card)) errors.push(`${card.name}: carta n\xE3o suportada pelo motor`);
  }
  return errors;
}
function prepareDecks(playerDeck, duelistId, rng, opponentDeck) {
  const sorted = [...playerDeck].sort((a, b) => a - b);
  const player = shuffleDeck(sorted, rng);
  const opponent = shuffleDeck(opponentDeck ? [...opponentDeck].sort((a, b) => a - b) : createDuelistDeck(duelistId, rng), rng);
  return { player, opponent };
}

// src/engine/fusionEngine.ts
function fuseOrNull(a, b) {
  return db.fusionExact(a, b) ?? db.fusionExact(b, a);
}
var isMonster = (id) => db.getCard(id).kind === "monster";
var isEquip = (id) => db.getCard(id).kind === "equip";
function supportedFusion(a, b) {
  const result = fuseOrNull(a, b);
  return result !== null && isSupported(db.getCard(result)) ? result : null;
}
function resolveChain(cardIds, equipLevelOf, start, reverseEquip) {
  const steps = [];
  const discarded = [];
  const discardedInputIndices = [];
  let monster = start ? { ...start, equipCardIds: [...start.equipCardIds] } : null;
  let monsterSources = start ? [-1] : [];
  let trailing = null;
  let trailingSources = [];
  const fresh = (id) => ({ cardId: id, equipLevels: 0, equipCardIds: [], curseLevels: 0, isFusionResult: false });
  const discardSources = (ids, sources) => {
    discarded.push(...ids);
    discardedInputIndices.push(...sources);
  };
  const setFusionResult = (id, sources) => {
    if (isMonster(id)) {
      monster = { ...fresh(id), isFusionResult: true };
      monsterSources = [...sources];
      trailing = null;
      trailingSources = [];
    } else {
      monster = null;
      monsterSources = [];
      trailing = id;
      trailingSources = [...sources];
    }
  };
  for (const [inputIndex, id] of cardIds.entries()) {
    if (monster === null && trailing === null) {
      if (isMonster(id)) {
        monster = fresh(id);
        monsterSources = [inputIndex];
      } else {
        trailing = id;
        trailingSources = [inputIndex];
      }
      continue;
    }
    if (monster !== null) {
      const fused2 = supportedFusion(monster.cardId, id);
      if (fused2 !== null) {
        steps.push({ inputs: [monster.cardId, id], output: fused2, kind: "fusion" });
        setFusionResult(fused2, [...monsterSources, inputIndex]);
      } else if (isMonster(id)) {
        steps.push({ inputs: [monster.cardId, id], output: id, kind: "none" });
        discardSources([monster.cardId, ...monster.equipCardIds], monsterSources);
        monster = fresh(id);
        monsterSources = [inputIndex];
      } else if (isEquip(id) && db.canEquip(monster.cardId, id)) {
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: "equip" });
        const levels = equipLevelOf(id);
        const reversed = reverseEquip?.(id) ?? false;
        monster = reversed ? { ...monster, equipLevels: monster.equipLevels - levels, equipCardIds: [...monster.equipCardIds, id] } : { ...monster, equipLevels: monster.equipLevels + levels, equipCardIds: [...monster.equipCardIds, id] };
        monsterSources = [...monsterSources, inputIndex];
      } else {
        steps.push({ inputs: [monster.cardId, id], output: monster.cardId, kind: "none" });
        discardSources([id], [inputIndex]);
      }
      continue;
    }
    const previous = trailing;
    const fused = supportedFusion(previous, id);
    if (fused !== null) {
      steps.push({ inputs: [previous, id], output: fused, kind: "fusion" });
      setFusionResult(fused, [...trailingSources, inputIndex]);
    } else if (isMonster(id)) {
      if (isEquip(previous) && db.canEquip(id, previous)) {
        steps.push({ inputs: [previous, id], output: id, kind: "equip" });
        const levels = equipLevelOf(previous);
        const reversed = reverseEquip?.(previous) ?? false;
        monster = {
          ...fresh(id),
          equipLevels: reversed ? -levels : levels,
          equipCardIds: [previous]
        };
        monsterSources = [...trailingSources, inputIndex];
        trailing = null;
        trailingSources = [];
      } else {
        steps.push({ inputs: [previous, id], output: id, kind: "none" });
        discardSources([previous], trailingSources);
        monster = fresh(id);
        monsterSources = [inputIndex];
        trailing = null;
        trailingSources = [];
      }
    } else {
      steps.push({ inputs: [previous, id], output: id, kind: "none" });
      discardSources([previous], trailingSources);
      trailing = id;
      trailingSources = [inputIndex];
    }
  }
  return { monster, trailingCardId: trailing, steps, discarded, discardedInputIndices };
}

// src/types/player.ts
var otherPlayer = (id) => id === "player" ? "opponent" : "player";

// src/engine/turnManager.ts
function setWinner(state, winner, reason, events) {
  if (state.winner) return;
  state.winner = winner;
  state.winReason = reason;
  state.phase = "ended";
  events.push({ type: "game-over", winner, reason });
}
function applyDamage(state, who, amount, events) {
  if (amount <= 0 || state.winner) return;
  const p = state.players[who];
  p.lp = Math.max(0, p.lp - amount);
  events.push({ type: "damage", player: who, amount });
  if (p.lp === 0) setWinner(state, otherPlayer(who), "life-points", events);
}
function applyHeal(state, who, amount, events) {
  if (amount <= 0 || state.winner) return;
  state.players[who].lp += amount;
  events.push({ type: "heal", player: who, amount });
}
function checkExodia(state, events) {
  for (const id of [state.active, otherPlayer(state.active)]) {
    const hand = state.players[id].hand;
    if (EXODIA_PIECES.every((piece) => hand.includes(piece))) {
      setWinner(state, id, "exodia", events);
      return;
    }
  }
}
function drawToHandSize(state, who, events) {
  const p = state.players[who];
  while (p.hand.length < p.handSize && !state.winner) {
    const cardId = p.deck.shift();
    if (cardId === void 0) {
      setWinner(state, otherPlayer(who), "deck-out", events);
      return;
    }
    p.hand.push(cardId);
    events.push({ type: "draw", player: who, cardId });
  }
}
function isAttackBlocked(state, who) {
  return state.players[otherPlayer(who)].spells.some((s) => s?.cardId === SWORDS_CARD_ID && !s.faceDown);
}
function startTurn(state, events) {
  state.stats[state.active].turns += 1;
  state.phase = "main";
  state.hasPlayed = false;
  state.hasActivatedSet = false;
  for (const m of state.players[state.active].monsters) if (m) m.hasAttacked = false;
  events.push({ type: "turn-start", player: state.active, turn: state.turn });
  drawToHandSize(state, state.active, events);
  if (!state.winner) checkExodia(state, events);
}
function finishTurn(state, events) {
  const ending = state.active;
  const opp = state.players[otherPlayer(ending)];
  opp.spells.forEach((slot, i) => {
    if (slot && slot.cardId === SWORDS_CARD_ID && slot.turnsLeft !== null && !slot.faceDown) {
      slot.turnsLeft -= 1;
      if (slot.turnsLeft <= 0) {
        opp.graveyard.push(slot.cardId);
        opp.spells[i] = null;
      }
    }
  });
  state.active = otherPlayer(ending);
  state.turn += 1;
  startTurn(state, events);
}

// src/types/game.ts
var RuleError = class extends Error {
  constructor(message) {
    super(message);
    this.name = "RuleError";
  }
};

// src/engine/gameEngine.ts
var STARTING_LP = 8e3;
var PLAYER_HAND_SIZE = 5;
function emptyStats() {
  return {
    turns: 0,
    fusions: 0,
    effectiveAttacks: 0,
    defensiveWins: 0,
    faceDownPlays: 0,
    equipMagics: 0,
    pureMagics: 0,
    trapsTriggered: 0
  };
}
function createGame(opts) {
  const rng = createRng(opts.seed);
  const duelist = db.getDuelist(opts.duelistId);
  const decks = prepareDecks(opts.playerDeck, opts.duelistId, rng, opts.opponentDeck);
  const base = (id, name, deck, handSize) => ({
    id,
    name,
    lp: STARTING_LP,
    deck,
    hand: [],
    graveyard: [],
    handSize,
    ...newPlayerZones()
  });
  const state = {
    opponentId: opts.duelistId,
    rngSeed: rng.seed,
    rngDelta: rng.delta,
    turn: 1,
    active: "player",
    phase: "main",
    hasPlayed: false,
    hasActivatedSet: false,
    terrain: null,
    players: {
      player: base("player", opts.playerName ?? "Jogador", decks.player, PLAYER_HAND_SIZE),
      opponent: base("opponent", opts.opponentName ?? duelist.name, decks.opponent, duelist.handSize)
    },
    stats: { player: emptyStats(), opponent: emptyStats() },
    winner: null,
    winReason: null,
    nextUid: 1
  };
  const events = [];
  drawToHandSize(state, "opponent", events);
  startTurn(state, events);
  return { state, events };
}
function chainStart(state, who, fieldSlot) {
  if (fieldSlot === void 0) return void 0;
  const m = state.players[who].monsters[fieldSlot];
  if (!m) return "invalid";
  return { cardId: m.cardId, equipLevels: m.equipLevels, equipCardIds: [...m.equipCardIds], curseLevels: m.curseLevels, isFusionResult: m.isFusionResult };
}
function evaluateChain(ids, start, reverseEquip) {
  if (ids.length === 0) return { valid: false, reason: "Selecione ao menos uma carta" };
  for (const id of ids) {
    const card = db.getCard(id);
    if (!isSupported(card)) return { valid: false, reason: "Carta n\xE3o suportada" };
  }
  const first = db.getCard(ids[0]);
  if (ids.length === 1 && start && first.kind === "equip" && !db.canEquip(start.cardId, first.id)) {
    return { valid: false, reason: "Esse equipamento n\xE3o pode ser usado nesse monstro" };
  }
  const chain = resolveChain(ids, equipLevelsOf, start, reverseEquip);
  const hasMultipleMaterials = ids.length > 1 || start !== void 0;
  const lastStep = chain.steps.at(-1);
  const failedFinalMonsterPair = lastStep?.kind === "none" && db.getCard(lastStep.inputs[0]).kind === "monster" && db.getCard(lastStep.inputs[1]).kind === "monster";
  if (hasMultipleMaterials && failedFinalMonsterPair) {
    return {
      valid: true,
      reason: "Combina\xE7\xE3o incompat\xEDvel \u2014 as cartas anteriores ser\xE3o descartadas e a \xFAltima ser\xE1 jogada normalmente.",
      chain,
      fallbackPlay: true,
      resultCardId: ids.at(-1)
    };
  }
  const failedFinalNonMonsterPair = hasMultipleMaterials && lastStep?.kind === "none" && chain.monster === null && chain.trailingCardId !== null;
  if (failedFinalNonMonsterPair) {
    return {
      valid: true,
      reason: "Combina\xE7\xE3o incompat\xEDvel \u2014 a primeira carta do par ser\xE1 descartada e a \xFAltima ser\xE1 jogada normalmente.",
      chain,
      fallbackPlay: true,
      resultCardId: ids.at(-1)
    };
  }
  if (chain.monster === null) {
    if (chain.trailingCardId !== null && chain.steps.some((step) => step.kind === "fusion")) {
      return { valid: true, chain, resultCardId: chain.trailingCardId };
    }
    return { valid: false, reason: "A combina\xE7\xE3o n\xE3o gera uma carta jog\xE1vel", chain };
  }
  const inPlace = start !== void 0 && chain.monster.cardId === start.cardId && chain.steps.every((s) => (s.kind === "equip" || s.kind === "none") && s.output === start.cardId);
  return { valid: true, chain, resultCardId: chain.monster.cardId, inPlace };
}
function previewChain(state, who, handIndices, fieldSlot) {
  const hand = state.players[who].hand;
  if (handIndices.length === 0) return { valid: false, reason: "Selecione ao menos uma carta" };
  if (new Set(handIndices).size !== handIndices.length) return { valid: false, reason: "Carta repetida na sele\xE7\xE3o" };
  if (handIndices.some((i) => !Number.isInteger(i) || i < 0 || i >= hand.length)) {
    return { valid: false, reason: "\xCDndice de m\xE3o inv\xE1lido" };
  }
  const start = chainStart(state, who, fieldSlot);
  if (start === "invalid") return { valid: false, reason: "N\xE3o h\xE1 monstro nesse espa\xE7o do campo" };
  const ids = handIndices.map((i) => hand[i]);
  const cards2 = ids.map((id) => db.getCard(id));
  if (cards2.some((card) => !isSupported(card))) return { valid: false, reason: "Carta n\xE3o suportada" };
  let reverseTraps = state.players[otherPlayer(who)].spells.filter(
    (slot) => slot?.faceDown && slot.cardId === REVERSE_TRAP_ID
  ).length;
  const reverseEquip = () => {
    if (reverseTraps <= 0) return false;
    reverseTraps -= 1;
    return true;
  };
  return evaluateChain(ids, start, reverseEquip);
}
function newMonster(state, cm, pl) {
  return {
    uid: state.nextUid++,
    cardId: cm.cardId,
    faceDown: pl.faceDown,
    position: pl.position,
    star: pl.star,
    equipLevels: cm.equipLevels,
    equipCardIds: [...cm.equipCardIds],
    curseLevels: cm.curseLevels,
    isFusionResult: cm.isFusionResult ?? false,
    hasAttacked: false
  };
}
function resolvePlacement(card, pl) {
  const stars = card.stars;
  if (!stars) throw new RuleError("Carta sem estrelas guardi\xE3s");
  const star = pl?.star ?? stars[0];
  if (!stars.includes(star)) throw new RuleError(`${card.name} n\xE3o possui a estrela ${star}`);
  const faceDown = pl?.faceDown ?? false;
  return { faceDown, position: pl?.position ?? (faceDown ? "defense" : "attack"), star };
}
function assertMainPhase(state) {
  if (state.winner) throw new RuleError("A partida j\xE1 terminou");
  if (state.phase !== "main") throw new RuleError("S\xF3 \xE9 poss\xEDvel jogar cartas na fase principal");
}
function assertCanPlay(state) {
  assertMainPhase(state);
  if (state.hasPlayed) throw new RuleError("J\xE1 jogou uma carta neste turno");
}
function assertCanActivateSet(state) {
  assertMainPhase(state);
}
function destroyList(state, who, slots, events) {
  for (const slot of slots) {
    const cardId = destroyMonsterAt(state, who, slot);
    if (cardId !== null) events.push({ type: "destroyed", player: who, slot, cardId });
  }
}
function slotsWhere(p, pred) {
  const out = [];
  p.monsters.forEach((m, i) => {
    if (m && pred(m)) out.push(i);
  });
  return out;
}
function flipUp(state, who, events) {
  state.players[who].monsters.forEach((m, slot) => {
    if (m?.faceDown) {
      m.faceDown = false;
      events.push({ type: "flip", player: who, slot, cardId: m.cardId });
    }
  });
}
function consumeSetTrap(state, owner, matches, onConsumed) {
  const player = state.players[owner];
  const slotIndex = player.spells.findIndex((slot) => {
    if (!slot?.faceDown) return false;
    const effect = TRAP_EFFECTS[slot.cardId];
    return effect !== void 0 && matches(effect);
  });
  if (slotIndex < 0) return null;
  const cardId = player.spells[slotIndex].cardId;
  player.spells[slotIndex] = null;
  player.graveyard.push(cardId);
  state.stats[owner].trapsTriggered += 1;
  onConsumed?.(slotIndex, cardId);
  return cardId;
}
function consumeChainReverseTraps(state, who, chain) {
  const equipCount = chain.steps.filter((step) => step.kind === "equip").length;
  for (let i = 0; i < equipCount; i++) {
    if (consumeSetTrap(state, otherPlayer(who), (effect) => effect.kind === "reverse-equip") === null) break;
  }
}
function resolveAttackTrap(state, owner, attacker, events) {
  const atk = effectiveStats(attacker, state.terrain).atk;
  let result = null;
  const consumed = consumeSetTrap(state, owner, (effect) => {
    if (effect.kind === "cancel-attack") {
      result = "cancel";
      return true;
    }
    if (effect.kind === "destroy-attacker" && (effect.maxAtk === void 0 || atk <= effect.maxAtk)) {
      result = "destroy";
      return true;
    }
    return false;
  }, (slot, cardId) => {
    if (result === "cancel") events.push({ type: "trap", player: owner, slot, cardId, effect: "cancel-attack" });
  });
  return consumed === null ? null : result;
}
function resolveMagic(state, who, cardId, effect, events) {
  const foe = otherPlayer(who);
  const me = state.players[who];
  const opp = state.players[foe];
  events.push({ type: "magic", player: who, cardId });
  switch (effect.kind) {
    case "damage": {
      const reflected = consumeSetTrap(state, foe, (trap) => trap.kind === "reflect-damage") !== null;
      applyDamage(state, reflected ? who : foe, effect.amount, events);
      break;
    }
    case "heal": {
      const reversed = consumeSetTrap(state, foe, (trap) => trap.kind === "reverse-heal") !== null;
      if (reversed) applyDamage(state, who, effect.amount, events);
      else applyHeal(state, who, effect.amount, events);
      break;
    }
    case "raigeki":
      destroyList(state, foe, slotsWhere(opp, () => true), events);
      break;
    case "dark-hole":
      destroyList(state, who, slotsWhere(me, () => true), events);
      destroyList(state, foe, slotsWhere(opp, () => true), events);
      break;
    case "destroy-type": {
      const match = (m) => effect.types.includes(db.getCard(m.cardId).type);
      destroyList(state, foe, slotsWhere(opp, match), events);
      if (effect.side === "both") destroyList(state, who, slotsWhere(me, match), events);
      break;
    }
    case "destroy-atk-min":
      destroyList(state, foe, slotsWhere(opp, (m) => effectiveStats(m, state.terrain).atk >= effect.min), events);
      break;
    case "terrain":
      state.terrain = effect.terrain;
      events.push({ type: "terrain", terrain: effect.terrain });
      break;
    case "stop-defense":
      opp.monsters.forEach((m, slot) => {
        if (m && m.position === "defense") {
          m.position = "attack";
          m.faceDown = false;
          events.push({ type: "position", player: foe, slot, position: "attack", faceDown: false });
        }
      });
      break;
    case "swords":
      flipUp(state, foe, events);
      break;
    case "reveal-all":
      flipUp(state, who, events);
      flipUp(state, foe, events);
      break;
    case "feather-duster":
      opp.spells.forEach((s, i) => {
        if (s) {
          opp.graveyard.push(s.cardId);
          opp.spells[i] = null;
        }
      });
      opp.monsters.forEach((monster) => {
        if (!monster || monster.equipCardIds.length === 0) return;
        opp.graveyard.push(...monster.equipCardIds);
        monster.equipCardIds = [];
        monster.equipLevels = 0;
      });
      break;
    case "shadow-spell":
      for (const m of opp.monsters) if (m) m.curseLevels += 2;
      break;
    case "cursebreaker":
      for (const p of [me, opp]) for (const m of p.monsters) if (m) m.curseLevels = 0;
      break;
  }
}
function canonicalSpellSlot(state, cardId, faceDown, isFusionResult = false) {
  return {
    uid: state.nextUid++,
    cardId,
    ...isFusionResult ? { isFusionResult: true } : {},
    faceDown,
    turnsLeft: cardId === SWORDS_CARD_ID && !faceDown ? SWORDS_TURNS : null
  };
}
function summonRitual(state, who, ritualId, placement, events) {
  const info = db.getRitual(ritualId);
  if (!info) throw new RuleError("Ritual desconhecido");
  const p = state.players[who];
  const used = [];
  for (const mat of info.materials) {
    const slot2 = p.monsters.findIndex((m, i) => m !== null && !m.faceDown && m.cardId === mat && !used.includes(i));
    if (slot2 < 0) throw new RuleError("Os monstros exigidos pelo ritual n\xE3o est\xE3o virados para cima no seu campo");
    used.push(slot2);
  }
  const result = db.getCard(info.result);
  const pl = resolvePlacement(result, placement);
  destroyList(state, who, used, events);
  const slot = placement?.slot ?? firstFreeSlot(p.monsters);
  if (slot < 0 || p.monsters[slot] !== null) throw new RuleError("Sem espa\xE7o de monstro para o ritual");
  p.monsters[slot] = newMonster(state, { cardId: info.result, equipLevels: 0, equipCardIds: [], curseLevels: 0 }, pl);
  events.push({ type: "ritual", player: who, ritualId, resultId: info.result });
  events.push({ type: "summon", player: who, cardId: info.result, slot, faceDown: pl.faceDown, position: pl.position });
}
function assertRitualPlayable(state, who, ritualId) {
  const info = db.getRitual(ritualId);
  if (!info) throw new RuleError("Ritual desconhecido");
  const p = state.players[who];
  const used = [];
  for (const mat of info.materials) {
    const slot = p.monsters.findIndex((m, i) => m !== null && !m.faceDown && m.cardId === mat && !used.includes(i));
    if (slot < 0) throw new RuleError("Os monstros exigidos pelo ritual n\xE3o est\xE3o virados para cima no seu campo");
    used.push(slot);
  }
}
function playEquipOnField(state, who, equipId, slot, events) {
  const m = state.players[who].monsters[slot];
  if (!m) throw new RuleError("N\xE3o h\xE1 monstro nesse espa\xE7o do campo");
  if (!db.canEquip(m.cardId, equipId)) throw new RuleError("Esse equipamento n\xE3o pode ser usado nesse monstro");
  const reversed = consumeSetTrap(state, otherPlayer(who), (effect) => effect.kind === "reverse-equip") !== null;
  m.equipLevels += (reversed ? -1 : 1) * equipLevelsOf(equipId);
  m.equipCardIds.push(equipId);
  events.push({ type: "equip", player: who, equipId, slot });
}
function doPlay(state, who, a, events, isFusionResult = false) {
  assertCanPlay(state);
  const p = state.players[who];
  const hand = p.hand;
  if (a.handIndices.length === 0) throw new RuleError("Selecione ao menos uma carta");
  if (new Set(a.handIndices).size !== a.handIndices.length) throw new RuleError("Carta repetida na sele\xE7\xE3o");
  if (a.handIndices.some((i) => !Number.isInteger(i) || i < 0 || i >= hand.length)) throw new RuleError("\xCDndice de m\xE3o inv\xE1lido");
  const ids = a.handIndices.map((i) => hand[i]);
  const first = db.getCard(ids[0]);
  const removeFromHand = (exceptIndex) => {
    [...a.handIndices].filter((i) => i !== exceptIndex).sort((x, y) => y - x).forEach((i) => hand.splice(i, 1));
  };
  if (ids.length === 1 && first.kind !== "monster" && !(first.kind === "equip" && a.fieldSlot !== void 0)) {
    if (!isSupported(first)) throw new RuleError(`${first.name} n\xE3o \xE9 suportada pelo motor`);
    const faceDown = a.faceDown ?? false;
    if (first.kind === "equip" && !faceDown) throw new RuleError("O equipamento precisa de um monstro alvo ou ser colocado virado para baixo");
    const slotIdx = firstFreeSlot(p.spells);
    if (faceDown || first.id === SWORDS_CARD_ID) {
      if (slotIdx < 0) throw new RuleError("N\xE3o h\xE1 espa\xE7o livre para cartas de m\xE1gica");
    }
    if (faceDown) {
      removeFromHand();
      p.spells[slotIdx] = canonicalSpellSlot(state, first.id, true, isFusionResult);
      state.stats[who].faceDownPlays += 1;
      events.push({ type: "set-spell", player: who, slot: slotIdx });
    } else if (first.kind === "ritual") {
      assertRitualPlayable(state, who, first.id);
      removeFromHand();
      p.graveyard.push(first.id);
      summonRitual(state, who, first.id, a.placement, events);
    } else {
      const effect = MAGIC_EFFECTS[first.id];
      removeFromHand();
      state.stats[who].pureMagics += 1;
      if (first.id === SWORDS_CARD_ID) p.spells[slotIdx] = canonicalSpellSlot(state, first.id, false, isFusionResult);
      else p.graveyard.push(first.id);
      resolveMagic(state, who, first.id, effect, events);
    }
    state.hasPlayed = true;
    return;
  }
  const preview = previewChain(state, who, a.handIndices, a.fieldSlot);
  if (preview.fallbackPlay) {
    if (preview.chain) consumeChainReverseTraps(state, who, preview.chain);
    const fieldMaterial = a.fieldSlot === void 0 ? null : p.monsters[a.fieldSlot];
    const lastHandIndex = a.handIndices[a.handIndices.length - 1];
    const discardedIds = ids.slice(0, -1);
    removeFromHand(lastHandIndex);
    p.graveyard.push(...discardedIds);
    if (fieldMaterial && a.fieldSlot !== void 0) {
      p.graveyard.push(fieldMaterial.cardId, ...fieldMaterial.equipCardIds);
      p.monsters[a.fieldSlot] = null;
    }
    events.push({
      type: "fusion-failed",
      player: who,
      inputs: fieldMaterial ? [fieldMaterial.cardId, ...ids] : [...ids],
      ...fieldMaterial && a.fieldSlot !== void 0 ? { fieldSlot: a.fieldSlot } : {}
    });
    const newLastIndex = lastHandIndex - a.handIndices.slice(0, -1).filter((index) => index < lastHandIndex).length;
    doPlay(state, who, {
      ...a,
      handIndices: [newLastIndex],
      fieldSlot: void 0,
      ...db.getCard(ids.at(-1)).kind === "equip" && a.faceDown === void 0 ? { faceDown: true } : {}
    }, events);
    return;
  }
  if (!preview.valid || !preview.chain) throw new RuleError(preview.reason ?? "Jogada inv\xE1lida");
  const chain = preview.chain;
  consumeChainReverseTraps(state, who, chain);
  const fusionSteps = chain.steps.filter((step) => step.kind === "fusion").length;
  const equipSteps = chain.steps.filter((step) => step.kind === "equip").length;
  state.stats[who].fusions += fusionSteps;
  state.stats[who].equipMagics += equipSteps;
  if (!chain.monster) {
    const resultId = chain.trailingCardId;
    if (resultId === null || !chain.steps.some((step) => step.kind === "fusion")) {
      throw new RuleError(preview.reason ?? "Jogada inv\xE1lida");
    }
    const resultCard2 = db.getCard(resultId);
    if (!isSupported(resultCard2)) throw new RuleError(`${resultCard2.name} n\xE3o \xE9 suportada pelo motor`);
    const consumed2 = ids.slice();
    const oldFieldMonster2 = a.fieldSlot === void 0 ? null : p.monsters[a.fieldSlot];
    if (oldFieldMonster2 && a.fieldSlot !== void 0) {
      consumed2.push(oldFieldMonster2.cardId, ...oldFieldMonster2.equipCardIds);
      p.monsters[a.fieldSlot] = null;
    }
    removeFromHand();
    p.graveyard.push(...consumed2);
    events.push({ type: "fusion", player: who, steps: chain.steps, resultId });
    p.hand.push(resultId);
    const generatedIndex = p.hand.length - 1;
    doPlay(state, who, {
      type: "play",
      handIndices: [generatedIndex],
      ...resultCard2.kind === "equip" || resultCard2.kind === "ritual" ? { faceDown: true } : {}
    }, events, true);
    return;
  }
  const cm = chain.monster;
  const resultCard = db.getCard(cm.cardId);
  if (preview.inPlace && a.fieldSlot !== void 0) {
    const target = p.monsters[a.fieldSlot];
    removeFromHand();
    target.equipLevels = cm.equipLevels;
    target.equipCardIds = [...cm.equipCardIds];
    p.graveyard.push(...chain.discarded);
    for (const s of chain.steps) if (s.kind === "equip") events.push({ type: "equip", player: who, equipId: s.inputs[1], slot: a.fieldSlot });
    state.hasPlayed = true;
    return;
  }
  const pl = resolvePlacement(resultCard, a.placement);
  let slot;
  if (a.fieldSlot !== void 0) {
    slot = a.fieldSlot;
  } else {
    slot = a.placement?.slot ?? firstFreeSlot(p.monsters);
    if (slot < 0) throw new RuleError("N\xE3o h\xE1 espa\xE7o livre para monstros");
    if (p.monsters[slot] !== null) throw new RuleError("Esse espa\xE7o de monstro est\xE1 ocupado");
  }
  const consumed = ids.slice();
  const oldFieldMonster = a.fieldSlot !== void 0 ? p.monsters[a.fieldSlot] : null;
  if (oldFieldMonster) {
    consumed.push(oldFieldMonster.cardId, ...oldFieldMonster.equipCardIds);
    p.monsters[a.fieldSlot] = null;
  }
  const keepIdx = consumed.indexOf(cm.cardId);
  if (keepIdx >= 0 && chain.steps.every((s) => s.kind !== "fusion")) consumed.splice(keepIdx, 1);
  for (const eq of cm.equipCardIds) {
    const i = consumed.indexOf(eq);
    if (i >= 0) consumed.splice(i, 1);
  }
  removeFromHand();
  p.graveyard.push(...consumed);
  if (pl.faceDown) state.stats[who].faceDownPlays += 1;
  const m = newMonster(state, cm, pl);
  p.monsters[slot] = m;
  if (chain.steps.some((s) => s.kind === "fusion")) {
    events.push({ type: "fusion", player: who, steps: chain.steps, resultId: cm.cardId });
  }
  events.push({ type: "summon", player: who, cardId: cm.cardId, slot, faceDown: m.faceDown, position: m.position });
  state.hasPlayed = true;
}
function doActivateSet(state, who, a, events) {
  assertCanActivateSet(state);
  const p = state.players[who];
  const slot = p.spells[a.spellSlot];
  if (!slot || !slot.faceDown) throw new RuleError("N\xE3o h\xE1 carta virada para baixo nesse espa\xE7o");
  const card = db.getCard(slot.cardId);
  if (card.kind === "equip") {
    if (a.targetSlot === void 0) throw new RuleError("Escolha o monstro que receber\xE1 o equipamento");
    playEquipOnField(state, who, card.id, a.targetSlot, events);
    state.stats[who].equipMagics += 1;
    p.spells[a.spellSlot] = null;
  } else if (card.kind === "ritual") {
    assertRitualPlayable(state, who, card.id);
    p.spells[a.spellSlot] = null;
    p.graveyard.push(card.id);
    summonRitual(state, who, card.id, a.placement, events);
  } else {
    const effect = MAGIC_EFFECTS[card.id];
    if (!effect) throw new RuleError(`${card.name} n\xE3o \xE9 suportada pelo motor`);
    state.stats[who].pureMagics += 1;
    if (card.id === SWORDS_CARD_ID) {
      slot.faceDown = false;
      slot.turnsLeft = SWORDS_TURNS;
    } else {
      p.spells[a.spellSlot] = null;
      p.graveyard.push(card.id);
    }
    resolveMagic(state, who, card.id, effect, events);
  }
  state.hasActivatedSet = true;
}
function doSetPosition(state, who, a, events) {
  if (state.winner) throw new RuleError("A partida j\xE1 terminou");
  const m = state.players[who].monsters[a.slot];
  if (!m) throw new RuleError("N\xE3o h\xE1 monstro nesse espa\xE7o");
  if (m.hasAttacked) throw new RuleError("Esse monstro j\xE1 atacou; a posi\xE7\xE3o est\xE1 travada neste turno");
  if (!m.faceDown && m.position === a.position) throw new RuleError("O monstro j\xE1 est\xE1 nessa posi\xE7\xE3o");
  m.faceDown = a.faceDown ?? m.faceDown;
  m.position = a.position;
  events.push({ type: "position", player: who, slot: a.slot, position: a.position, faceDown: m.faceDown });
}
function attackBlockReason(state, who, slot) {
  if (state.winner) return "A partida j\xE1 terminou";
  if (state.turn === 1) return "N\xE3o \xE9 poss\xEDvel atacar no primeiro turno da partida";
  if (isAttackBlocked(state, who)) return "Swords of Revealing Light impede seus ataques";
  const attacker = state.players[who].monsters[slot];
  if (!attacker) return "N\xE3o h\xE1 monstro atacante nesse espa\xE7o";
  if (attacker.hasAttacked) return "Esse monstro j\xE1 atacou neste turno";
  return null;
}
function doAttack(state, who, a, events) {
  const blockReason = attackBlockReason(state, who, a.attackerSlot);
  if (blockReason) throw new RuleError(blockReason);
  const foe = otherPlayer(who);
  const attacker = state.players[who].monsters[a.attackerSlot];
  if (!attacker) throw new RuleError("N\xE3o h\xE1 monstro atacante nesse espa\xE7o");
  const oppMonsters = state.players[foe].monsters;
  const hasTargets = oppMonsters.some((m) => m !== null);
  state.phase = "battle";
  if (attacker.position !== "attack" || attacker.faceDown) {
    attacker.position = "attack";
    attacker.faceDown = false;
    events.push({ type: "position", player: who, slot: a.attackerSlot, position: "attack", faceDown: false });
  }
  attacker.hasAttacked = true;
  events.push({ type: "attack", attacker: who, attackerSlot: a.attackerSlot, target: a.target });
  if (a.target === "direct") {
    if (hasTargets) throw new RuleError("H\xE1 monstros defendendo: ataque direto n\xE3o \xE9 permitido");
    const trap2 = resolveAttackTrap(state, foe, attacker, events);
    if (trap2 === "destroy") {
      destroyList(state, who, [a.attackerSlot], events);
      return;
    }
    if (trap2 === "cancel") return;
    applyDamage(state, foe, directAttackDamage(attacker, state.terrain), events);
    return;
  }
  const defender = oppMonsters[a.target];
  if (!defender) throw new RuleError("N\xE3o h\xE1 monstro alvo nesse espa\xE7o");
  const trap = resolveAttackTrap(state, foe, attacker, events);
  if (trap === "destroy") {
    destroyList(state, who, [a.attackerSlot], events);
    return;
  }
  if (trap === "cancel") return;
  if (defender.faceDown) {
    defender.faceDown = false;
    events.push({ type: "flip", player: foe, slot: a.target, cardId: defender.cardId });
  }
  const defenderWasAttack = defender.position === "attack";
  const defenderWasDefense = defender.position === "defense";
  const outcome = resolveBattle(attacker, defender, state.terrain);
  if (outcome.defenderDestroyed && defenderWasAttack) state.stats[who].effectiveAttacks += 1;
  if (defenderWasDefense && !outcome.defenderDestroyed) state.stats[foe].defensiveWins += 1;
  if (outcome.defenderDestroyed) destroyList(state, foe, [a.target], events);
  if (outcome.attackerDestroyed) destroyList(state, who, [a.attackerSlot], events);
  applyDamage(state, foe, outcome.damageToDefender, events);
  applyDamage(state, who, outcome.damageToAttacker, events);
}
function applyAction(state, action2) {
  if (state.winner) throw new RuleError("A partida j\xE1 terminou");
  const next = structuredClone(state);
  const events = [];
  const who = next.active;
  switch (action2.type) {
    case "play":
      doPlay(next, who, action2, events);
      break;
    case "activateSet":
      doActivateSet(next, who, action2, events);
      break;
    case "setPosition":
      doSetPosition(next, who, action2, events);
      break;
    case "attack":
      doAttack(next, who, action2, events);
      break;
    case "endTurn":
      finishTurn(next, events);
      break;
  }
  if (!next.winner && action2.type !== "endTurn") checkExodia(next, events);
  return { state: next, events };
}

// src/online/protocol.ts
var ONLINE_PROTOCOL_VERSION = "eclipse-pvp-v1";
var MAX_MESSAGE_BYTES = 64 * 1024;
function parseClientMessage(raw) {
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const message = value;
    if (typeof message.type !== "string") return null;
    if (message.type === "ping") return typeof message.t === "number" ? { type: "ping", t: message.t } : { type: "ping" };
    if (message.type === "queue.cancel") return { type: "queue.cancel" };
    if (message.type === "session.leave") return { type: "session.leave" };
    if (message.type === "duel.rematch") return { type: "duel.rematch" };
    if (message.type === "session.resume" && typeof message.roomId === "string" && typeof message.resumeToken === "string") {
      return { type: "session.resume", roomId: message.roomId, resumeToken: message.resumeToken };
    }
    if (message.type === "queue.join" && message.protocol === ONLINE_PROTOCOL_VERSION && typeof message.playerId === "string" && typeof message.displayName === "string" && Array.isArray(message.deck)) {
      const deck = message.deck.filter((id) => Number.isInteger(id));
      return { type: "queue.join", protocol: ONLINE_PROTOCOL_VERSION, playerId: message.playerId.slice(0, 80), displayName: message.displayName.slice(0, 40), deck };
    }
    if (message.type === "duel.action" && typeof message.actionId === "string" && typeof message.baseRevision === "number" && Number.isInteger(message.baseRevision) && message.action && typeof message.action === "object") {
      return { type: "duel.action", actionId: message.actionId.slice(0, 80), baseRevision: message.baseRevision, action: message.action };
    }
    return null;
  } catch {
    return null;
  }
}
function redactForSeat(state, seat) {
  const swapped = structuredClone(state);
  const hideOpponentSecrets = () => {
    const opponent = swapped.players.opponent;
    opponent.hand = [];
    opponent.deck = [];
    opponent.monsters = opponent.monsters.map((monster) => monster?.faceDown ? { ...monster, cardId: 0, equipCardIds: [] } : monster);
    opponent.spells = opponent.spells.map((spell) => spell?.faceDown ? { ...spell, cardId: 0 } : spell);
  };
  if (seat === "player") {
    hideOpponentSecrets();
    return swapped;
  }
  swapped.players = { player: { ...swapped.players.opponent, id: "player" }, opponent: { ...swapped.players.player, id: "opponent" } };
  swapped.stats = { player: swapped.stats.opponent, opponent: swapped.stats.player };
  swapped.active = state.active === "opponent" ? "player" : "opponent";
  swapped.winner = state.winner === "opponent" ? "player" : state.winner === "player" ? "opponent" : null;
  hideOpponentSecrets();
  return swapped;
}

// src/online/disconnectGrace.ts
function nextDisconnectDeadline(disconnectedAt, graceMs) {
  const timestamps = Object.values(disconnectedAt).filter((value) => typeof value === "number");
  if (timestamps.length === 0) return null;
  return Math.min(...timestamps) + graceMs;
}
function hasExpiredDisconnect(disconnectedAt, now, graceMs) {
  return Object.values(disconnectedAt).some((timestamp) => typeof timestamp === "number" && now - timestamp >= graceMs);
}

// server/authoritative-server.ts
var PORT = Number(process.env.PVP_PORT ?? process.env.PORT ?? 8787);
var HOST = process.env.PVP_HOST ?? "0.0.0.0";
var GRACE_MS = Number(process.env.PVP_GRACE_MS ?? 12e4);
var HEARTBEAT_MS = Number(process.env.PVP_HEARTBEAT_MS ?? 15e3);
var FINISHED_ROOM_TTL_MS = 10 * 6e4;
var alive = /* @__PURE__ */ new WeakMap();
var queue = [];
var rooms = /* @__PURE__ */ new Map();
var sockets = /* @__PURE__ */ new Map();
function send(socket, message) {
  if (!socket || socket.readyState !== import_websocket.default.OPEN) return;
  try {
    socket.send(JSON.stringify(message));
  } catch (cause) {
    console.error("[pvp] falha ao enviar", cause);
  }
}
function error(socket, code, message) {
  send(socket, { type: "error", code, message });
}
function validIdentity(value) {
  return /^[a-zA-Z0-9:_-]{1,80}$/.test(value);
}
function validDeck(deck) {
  try {
    const errors = validateDeck(deck, { requireSupported: true });
    return errors.length ? errors[0] : null;
  } catch {
    return "Deck cont\xE9m uma carta inv\xE1lida";
  }
}
function remapEvents(events, seat) {
  if (seat === "player") return events;
  return events.map((event) => {
    if ("player" in event && (event.player === "player" || event.player === "opponent")) return { ...event, player: event.player === "player" ? "opponent" : "player" };
    if ("attacker" in event && (event.attacker === "player" || event.attacker === "opponent")) return { ...event, attacker: event.attacker === "player" ? "opponent" : "player" };
    return event;
  });
}
function redactEvents(events) {
  return events.map((event) => {
    if (event.type === "draw" && event.player === "opponent") return { ...event, cardId: 0 };
    if (event.type === "summon" && event.player === "opponent" && event.faceDown) return { ...event, cardId: 0 };
    return event;
  });
}
function snapshot(room, seat, events = []) {
  return { type: "duel.snapshot", roomId: room.id, revision: room.revision, state: redactForSeat(room.state, seat), events: redactEvents(remapEvents(events, seat)) };
}
function broadcast(room, messageFactory) {
  for (const seat of ["player", "opponent"]) send(room.players[seat].socket, messageFactory(seat));
}
function scheduleRoomExpiry(room) {
  if (room.timer) clearTimeout(room.timer);
  room.timer = void 0;
  const deadline = nextDisconnectDeadline(room.disconnectedAt, GRACE_MS);
  if (deadline === null) return;
  room.timer = setTimeout(() => {
    room.timer = void 0;
    if (hasExpiredDisconnect(room.disconnectedAt, Date.now(), GRACE_MS)) closeRoom(room);
    else scheduleRoomExpiry(room);
  }, Math.max(0, deadline - Date.now()));
}
function closeRoom(room, exceptSocket) {
  if (room.closed) return;
  room.closed = true;
  if (room.timer) clearTimeout(room.timer);
  room.timer = void 0;
  for (const participant of Object.values(room.players)) {
    if (participant.socket && participant.socket !== exceptSocket) {
      send(participant.socket, { type: "duel.peer", status: "left" });
      sockets.delete(participant.socket);
    }
    participant.socket = null;
  }
  rooms.delete(room.id);
}
function matchQueue() {
  while (queue.length >= 2) {
    const a = queue.shift();
    const b = queue.shift();
    const room = {
      id: (0, import_node_crypto.randomUUID)(),
      players: { player: a, opponent: b },
      state: createGame({ seed: Math.floor(Math.random() * 4294967295), playerDeck: a.deck, opponentDeck: b.deck, duelistId: 1, playerName: a.displayName, opponentName: b.displayName }).state,
      revision: 1,
      disconnectedAt: {}
    };
    rooms.set(room.id, room);
    sockets.forEach((entry, socket) => {
      if (entry.participant === a) {
        entry.room = room;
        entry.seat = "player";
        send(socket, { type: "duel.found", roomId: room.id, seat: "player", opponentName: b.displayName, resumeToken: a.resumeToken, revision: room.revision, state: redactForSeat(room.state, "player") });
      }
      if (entry.participant === b) {
        entry.room = room;
        entry.seat = "opponent";
        send(socket, { type: "duel.found", roomId: room.id, seat: "opponent", opponentName: a.displayName, resumeToken: b.resumeToken, revision: room.revision, state: redactForSeat(room.state, "opponent") });
      }
    });
  }
}
function join(socket, message) {
  if (sockets.has(socket)) return error(socket, "ALREADY_QUEUED", "Voc\xEA j\xE1 est\xE1 na fila ou em um duelo");
  if (!validIdentity(message.playerId) || !message.displayName.trim()) return error(socket, "INVALID_IDENTITY", "Identidade inv\xE1lida");
  const deckError = validDeck(message.deck);
  if (deckError) return error(socket, "INVALID_DECK", deckError);
  const participant = { playerId: message.playerId, displayName: message.displayName.trim(), deck: [...message.deck], socket, resumeToken: (0, import_node_crypto.randomUUID)(), lastActionIds: /* @__PURE__ */ new Set(), rematchAccepted: false };
  queue.push(participant);
  sockets.set(socket, { participant });
  send(socket, { type: "queue.waiting", playerId: participant.playerId, queuePosition: queue.length });
  matchQueue();
}
function cancel(socket) {
  const entry = sockets.get(socket);
  if (!entry) return;
  const index = queue.indexOf(entry.participant);
  if (index >= 0) queue.splice(index, 1);
}
function resume(socket, roomId, token) {
  const room = rooms.get(roomId);
  if (!room) return error(socket, "ROOM_EXPIRED", "A sala expirou; entre novamente na fila");
  const seat = ["player", "opponent"].find((candidate) => room.players[candidate].resumeToken === token);
  if (!seat) return error(socket, "RESUME_DENIED", "Token de reconex\xE3o inv\xE1lido");
  const participant = room.players[seat];
  const existing = sockets.get(socket);
  if (existing && existing.participant !== participant) return error(socket, "ALREADY_QUEUED", "Esta conex\xE3o j\xE1 pertence a outra sess\xE3o");
  const previous = participant.socket;
  participant.socket = socket;
  sockets.set(socket, { participant, room, seat });
  if (previous && previous !== socket) {
    sockets.delete(previous);
    try {
      previous.close(4e3, "replaced");
    } catch {
    }
  }
  delete room.disconnectedAt[seat];
  scheduleRoomExpiry(room);
  send(socket, snapshot(room, seat));
  const other = seat === "player" ? "opponent" : "player";
  send(room.players[other].socket, { type: "duel.peer", status: "reconnected" });
  if (room.disconnectedAt[other] !== void 0) send(socket, { type: "duel.peer", status: "disconnected", graceMs: Math.max(0, GRACE_MS - (Date.now() - room.disconnectedAt[other])) });
}
function action(socket, message) {
  const entry = sockets.get(socket);
  if (!entry?.room || !entry.seat) return error(socket, "NOT_IN_DUEL", "Voc\xEA n\xE3o est\xE1 em um duelo");
  const room = entry.room;
  const participant = room.players[entry.seat];
  if (participant.socket !== socket) return error(socket, "STALE_SOCKET", "Esta conex\xE3o perdeu a autoridade");
  if (message.baseRevision !== room.revision) {
    send(socket, { type: "duel.rejected", actionId: message.actionId, code: "STALE_REVISION", message: "Estado desatualizado; sincronizando a sala", revision: room.revision });
    return send(socket, snapshot(room, entry.seat));
  }
  if (participant.lastActionIds.has(message.actionId)) return send(socket, snapshot(room, entry.seat));
  participant.lastActionIds.add(message.actionId);
  if (participant.lastActionIds.size > 100) participant.lastActionIds.delete(participant.lastActionIds.values().next().value);
  try {
    if (room.state.active !== entry.seat) throw new Error("N\xE3o \xE9 o seu turno");
    const result = applyAction(room.state, message.action);
    room.state = result.state;
    room.revision += 1;
    broadcast(room, (seat) => snapshot(room, seat, result.events));
    if (room.state.winner) broadcast(room, () => ({ type: "duel.result", winner: room.state.winner, reason: room.state.winReason ?? "life-points", revision: room.revision }));
  } catch (cause) {
    send(socket, { type: "duel.rejected", actionId: message.actionId, code: "INVALID_ACTION", message: cause instanceof Error ? cause.message : "Jogada inv\xE1lida", revision: room.revision });
  }
}
function rematch(socket) {
  const entry = sockets.get(socket);
  if (!entry?.room || !entry.seat) return error(socket, "NOT_IN_DUEL", "Voc\xEA n\xE3o est\xE1 em um duelo");
  const room = entry.room;
  if (!room.state.winner) return error(socket, "DUEL_IN_PROGRESS", "A revanche s\xF3 pode ser solicitada ap\xF3s o resultado");
  room.players[entry.seat].rematchAccepted = true;
  const acceptedCount = Number(room.players.player.rematchAccepted) + Number(room.players.opponent.rematchAccepted);
  broadcast(room, (seat) => ({ type: "duel.rematch", status: "waiting", acceptedCount, acceptedByMe: room.players[seat].rematchAccepted }));
  if (acceptedCount < 2) return;
  broadcast(room, () => ({ type: "duel.rematch", status: "starting", acceptedCount: 2, acceptedByMe: true }));
  room.state = createGame({
    seed: Math.floor(Math.random() * 4294967295),
    playerDeck: room.players.player.deck,
    opponentDeck: room.players.opponent.deck,
    duelistId: 1,
    playerName: room.players.player.displayName,
    opponentName: room.players.opponent.displayName
  }).state;
  room.revision += 1;
  for (const participant of Object.values(room.players)) {
    participant.rematchAccepted = false;
    participant.lastActionIds.clear();
  }
  broadcast(room, (seat) => snapshot(room, seat));
}
function leaveSession(socket) {
  const entry = sockets.get(socket);
  if (!entry?.room || !entry.seat) return cancel(socket);
  const room = entry.room;
  if (room.players[entry.seat].socket !== socket) {
    sockets.delete(socket);
    return;
  }
  closeRoom(room, socket);
  sockets.delete(socket);
}
function disconnect(socket) {
  const entry = sockets.get(socket);
  sockets.delete(socket);
  if (!entry?.room || !entry.seat) {
    if (entry) {
      const index = queue.indexOf(entry.participant);
      if (index >= 0) queue.splice(index, 1);
    }
    return;
  }
  const room = entry.room;
  if (room.closed || room.players[entry.seat].socket !== socket) return;
  room.players[entry.seat].socket = null;
  room.disconnectedAt[entry.seat] = Date.now();
  broadcast(room, () => ({ type: "duel.peer", status: "disconnected", graceMs: GRACE_MS }));
  scheduleRoomExpiry(room);
}
function createPvpServer() {
  const httpServer = (0, import_node_http.createServer)((_req, res) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, service: "eclipse-pvp", protocol: ONLINE_PROTOCOL_VERSION, queue: queue.length, rooms: rooms.size }));
  });
  const wss = new import_websocket_server.default({ server: httpServer, maxPayload: 64 * 1024 });
  wss.on("connection", (socket) => {
    alive.set(socket, true);
    socket.on("pong", () => alive.set(socket, true));
    socket.on("message", (data) => {
      alive.set(socket, true);
      try {
        handle(socket, data.toString());
      } catch (cause) {
        console.error("[pvp] erro ao tratar mensagem", cause);
        error(socket, "SERVER_ERROR", "Erro interno ao processar a mensagem");
      }
    });
    socket.on("close", () => disconnect(socket));
    socket.on("error", (cause) => {
      console.error("[pvp] erro de socket", cause);
      disconnect(socket);
    });
  });
  const handle = (socket, raw) => {
    const message = parseClientMessage(raw);
    if (!message) return error(socket, "BAD_MESSAGE", "Mensagem inv\xE1lida");
    if (message.type === "ping") return send(socket, { type: "pong", t: message.t });
    if (message.type === "queue.join") join(socket, message);
    else if (message.type === "queue.cancel") cancel(socket);
    else if (message.type === "session.leave") leaveSession(socket);
    else if (message.type === "session.resume") resume(socket, message.roomId, message.resumeToken);
    else if (message.type === "duel.action") action(socket, message);
    else if (message.type === "duel.rematch") rematch(socket);
  };
  const heartbeat = setInterval(() => {
    wss.clients.forEach((socket) => {
      if (alive.get(socket) === false) {
        socket.terminate();
        return;
      }
      alive.set(socket, false);
      if (socket.readyState === import_websocket.default.OPEN) {
        try {
          socket.ping();
        } catch {
          socket.terminate();
        }
      }
    });
    const now = Date.now();
    rooms.forEach((room) => {
      const nobody = !room.players.player.socket && !room.players.opponent.socket;
      const oldest = Math.min(...Object.values(room.disconnectedAt).filter((v) => typeof v === "number"));
      if (nobody && room.state.winner && now - oldest > FINISHED_ROOM_TTL_MS) closeRoom(room);
    });
  }, HEARTBEAT_MS);
  heartbeat.unref();
  httpServer.on("close", () => clearInterval(heartbeat));
  return httpServer;
}
if (process.env.VERCEL !== "1" && !process.env.VITEST && (process.env.PVP_SERVER_MODE === "standalone" || process.env.NODE_ENV !== "production")) {
  const pvpServer = createPvpServer();
  pvpServer.listen(PORT, HOST, () => console.log(`Eclipse PvP listening on http://${HOST}:${PORT}`));
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  GRACE_MS,
  createPvpServer
});
