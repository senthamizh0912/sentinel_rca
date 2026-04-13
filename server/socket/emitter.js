let io;

function init(ioInstance) {
  io = ioInstance;
}

function emit(event, data) {
  if (io) {
    io.emit(event, data);
  }
}

module.exports = { init, emit };
