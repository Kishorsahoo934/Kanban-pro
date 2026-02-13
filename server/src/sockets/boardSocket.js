module.exports = (io) => {
    io.on('connection', (socket) => {
        
        // User joins a specific board "room"
        socket.on('joinBoard', (boardId) => {
            socket.join(boardId);
            console.log(`User joined board: ${boardId}`);
        });

        // When a card is moved, broadcast to others in the same room
        socket.on('moveCard', (data) => {
            // data contains: { boardId, cardId, sourceCol, destCol, newOrder }
            socket.to(data.boardId).emit('cardMoved', data);
        });

        socket.on('disconnect', () => {
            console.log('User disconnected from socket');
        });
    });
};