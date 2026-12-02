const KANJI = {
    [PAWN]: '歩',
    [LANCE]: '香',
    [KNIGHT]: '桂',
    [SILVER]: '銀',
    [GOLD]: '金',
    [BISHOP]: '角',
    [ROOK]: '飛',
    [KING]: '王',
    [PRO_PAWN]: 'と',
    [PRO_LANCE]: '杏',
    [PRO_KNIGHT]: '圭',
    [PRO_SILVER]: '全',
    [HORSE]: '馬',
    [DRAGON]: '龍',
};

const HAND_ORDER = [ROOK, BISHOP, GOLD, SILVER, KNIGHT, LANCE, PAWN];

const COLORS = {
    board: '#e8c17a',
    grid: '#3d2a12',
    stand: '#c9a063',
    piece: '#f6dfae',
    pieceOutline: '#6b4a1f',
    text: '#1b1b1b',
    promotedText: '#b3261e',
    label: '#cbbca4',
    labelToMove: '#ffd76a',
    lastMove: 'rgba(120, 170, 60, 0.4)',
    selected: 'rgba(255, 230, 80, 0.6)',
    target: 'rgba(40, 90, 30, 0.6)',
    capture: 'rgba(200, 30, 30, 0.85)',
    check: 'rgba(220, 40, 40, 0.55)',
};

// Layout in cells. Gote's hand is left of the board at the top, Sente's hand right of it at the bottom.
// Each hand has its label in the half cell above it.
const BOARD_LEFT = 2.5;
const BOARD_TOP = 0.25;
const HAND_COLUMNS = 2;
const HAND_ROWS = 4;
const LABEL_HEIGHT = 0.5;
const LAYOUT_WIDTH = 14;
const LAYOUT_HEIGHT = 9.5;

class BoardView {
    constructor(canvas) {
        this.canvas = canvas;
        this.context = canvas.getContext('2d');
        this.cell = 0;
    }

    // Fits the canvas to the window, leaving room for the status line.
    resize() {
        const cell = Math.floor(Math.min(
            (window.innerWidth - 20) / LAYOUT_WIDTH,
            (window.innerHeight - 80) / LAYOUT_HEIGHT,
        ));
        const width = cell * LAYOUT_WIDTH;
        const height = cell * LAYOUT_HEIGHT;

        // Draw at device resolution so the canvas stays sharp on high-DPI screens.
        const scale = window.devicePixelRatio;

        this.cell = cell;
        this.canvas.style.width = width + 'px';
        this.canvas.style.height = height + 'px';
        this.canvas.width = Math.round(width * scale);
        this.canvas.height = Math.round(height * scale);

        this.context.scale(scale, scale);
        this.context.textAlign = 'center';
        this.context.textBaseline = 'middle';
    }

    // selection is null, { from: square } or { drop: type }. targets are the selected piece's legal moves.
    draw(game, selection, targets) {
        const position = game.position;

        this.context.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.drawBoard();
        this.drawHighlights(game, selection);
        this.drawGrid();
        this.drawPieces(position);
        this.drawTargets(position, targets);
        this.drawHand(game, SENTE, selection);
        this.drawHand(game, GOTE, selection);
    }

    drawBoard() {
        const { x, y } = this.squareOrigin(0);

        this.context.fillStyle = COLORS.board;
        this.context.fillRect(x, y, 9 * this.cell, 9 * this.cell);
    }

    drawHighlights(game, selection) {
        const lastMove = game.lastMove();

        if (lastMove) {
            if (!lastMove.drop) {
                this.tint(lastMove.from, COLORS.lastMove);
            }

            this.tint(lastMove.to, COLORS.lastMove);
        }

        if (selection && !selection.drop) {
            this.tint(selection.from, COLORS.selected);
        }

        if (game.inCheck) {
            const position = game.position;
            this.tint(position.kingSquares[position.sideToMove], COLORS.check);
        }
    }

    drawGrid() {
        const context = this.context;
        const { x, y } = this.squareOrigin(0);
        const size = 9 * this.cell;

        context.strokeStyle = COLORS.grid;
        context.lineWidth = 1;
        context.beginPath();

        for (let i = 0; i <= 9; i++) {
            const offset = i * this.cell;

            context.moveTo(x + offset, y);
            context.lineTo(x + offset, y + size);

            context.moveTo(x, y + offset);
            context.lineTo(x + size, y + offset);
        }

        context.stroke();
    }

    drawPieces(position) {
        for (let square = 0; square < 81; square++) {
            const piece = position.board[square];

            if (piece !== EMPTY) {
                const { x, y } = this.squareOrigin(square);
                this.drawPiece(piece, x, y);
            }
        }
    }

    // A dot on each empty square the selected piece can go to, a frame around each piece it can capture.
    drawTargets(position, targets) {
        const context = this.context;
        const cell = this.cell;

        // A promotion choice gives two moves to the same square, so draw each square once.
        const squares = new Set(targets.map((move) => move.to));

        for (const square of squares) {
            const { x, y } = this.squareOrigin(square);

            if (position.board[square] === EMPTY) {
                context.fillStyle = COLORS.target;
                context.beginPath();
                context.arc(x + cell / 2, y + cell / 2, cell * 0.13, 0, Math.PI * 2);
                context.fill();
            } else {
                context.strokeStyle = COLORS.capture;
                context.lineWidth = Math.max(2, cell * 0.06);
                context.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
            }
        }
    }

    drawHand(game, side, selection) {
        const context = this.context;
        const position = game.position;
        const cell = this.cell;
        const origin = this.handOrigin(side);
        const isToMove = !game.result && side === position.sideToMove;

        context.fillStyle = isToMove ? COLORS.labelToMove : COLORS.label;
        context.font = `bold ${Math.round(cell * 0.28)}px sans-serif`;
        context.fillText(SIDE_NAMES[side], origin.x + cell, origin.y - (LABEL_HEIGHT / 2) * cell);

        context.fillStyle = COLORS.stand;
        context.fillRect(origin.x, origin.y, HAND_COLUMNS * cell, HAND_ROWS * cell);

        for (const slot of this.handSlots(position, side)) {
            const isSelected = selection?.drop === slot.type && side === position.sideToMove;

            if (isSelected) {
                context.fillStyle = COLORS.selected;
                context.fillRect(slot.x, slot.y, cell, cell);
            }

            this.drawPiece(makePiece(slot.type, side), slot.x, slot.y);

            if (slot.count > 1) {
                context.fillStyle = COLORS.text;
                context.font = `bold ${Math.round(cell * 0.25)}px sans-serif`;
                context.fillText(slot.count, slot.x + cell * 0.85, slot.y + cell * 0.2);
            }
        }
    }

    // Draws a piece in the cell whose top-left corner is (x, y). Gote's pieces point down.
    drawPiece(piece, x, y) {
        const context = this.context;
        const type = typeOf(piece);
        const width = this.cell * 0.75;
        const height = this.cell * 0.85;

        context.save();
        context.translate(x + this.cell / 2, y + this.cell / 2);

        if (sideOf(piece) === GOTE) {
            context.rotate(Math.PI);
        }

        context.beginPath();
        context.moveTo(0, -height / 2);
        context.lineTo(width * 0.4, -height * 0.3);
        context.lineTo(width / 2, height / 2);
        context.lineTo(-width / 2, height / 2);
        context.lineTo(-width * 0.4, -height * 0.3);
        context.closePath();

        context.fillStyle = COLORS.piece;
        context.fill();
        context.strokeStyle = COLORS.pieceOutline;
        context.lineWidth = 1;
        context.stroke();

        context.fillStyle = isPromoted(type) ? COLORS.promotedText : COLORS.text;
        context.font = `${Math.round(height * 0.5)}px sans-serif`;
        context.fillText(KANJI[type], 0, height * 0.08);

        context.restore();
    }

    tint(square, color) {
        const { x, y } = this.squareOrigin(square);

        this.context.fillStyle = color;
        this.context.fillRect(x, y, this.cell, this.cell);
    }

    squareOrigin(square) {
        return {
            x: (BOARD_LEFT + colOf(square)) * this.cell,
            y: (BOARD_TOP + rowOf(square)) * this.cell,
        };
    }

    handOrigin(side) {
        if (side === GOTE) {
            return { x: 0, y: (BOARD_TOP + LABEL_HEIGHT) * this.cell };
        }

        return {
            x: (BOARD_LEFT + 9.5) * this.cell,
            y: (BOARD_TOP + 9 - HAND_ROWS) * this.cell,
        };
    }

    // Where each piece type in a hand is drawn, filling a 2 by 4 grid in HAND_ORDER.
    handSlots(position, side) {
        const origin = this.handOrigin(side);
        const slots = [];

        for (const type of HAND_ORDER) {
            const count = position.hands[side][type];

            if (count === 0) {
                continue;
            }

            const index = slots.length;

            slots.push({
                type,
                count,
                x: origin.x + (index % HAND_COLUMNS) * this.cell,
                y: origin.y + Math.floor(index / HAND_COLUMNS) * this.cell,
            });
        }

        return slots;
    }

    // Returns the board square at canvas point (x, y), or -1 when outside the board.
    squareAt(x, y) {
        const col = Math.floor(x / this.cell - BOARD_LEFT);
        const row = Math.floor(y / this.cell - BOARD_TOP);

        return isOnBoard(row, col) ? toSquare(row, col) : -1;
    }

    // Returns { side, type } of the hand piece at canvas point (x, y), or null.
    handPieceAt(position, x, y) {
        for (const side of [SENTE, GOTE]) {
            for (const slot of this.handSlots(position, side)) {
                const insideX = x >= slot.x && x < slot.x + this.cell;
                const insideY = y >= slot.y && y < slot.y + this.cell;

                if (insideX && insideY) {
                    return { side, type: slot.type };
                }
            }
        }

        return null;
    }
}
