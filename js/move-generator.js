// A move is { from, to, promote } for a piece on the board,
// or { drop, to } for a piece dropped from the hand, where drop is the piece type.

// Rows counted from the side's far edge: 0 is the last row.
function rowsFromFarEdge(row, side) {
    return side === SENTE ? row : 8 - row;
}

function inPromotionZone(row, side) {
    return rowsFromFarEdge(row, side) <= 2;
}

// A pawn or lance on the last row, or a knight on the last two, could never move again.
function wouldBeStuck(type, row, side) {
    const distance = rowsFromFarEdge(row, side);

    if (type === PAWN || type === LANCE) {
        return distance === 0;
    }

    if (type === KNIGHT) {
        return distance <= 1;
    }

    return false;
}

class MoveGenerator {
    constructor(position) {
        this.position = position;
    }

    legalMoves() {
        return this.candidateMoves().filter((move) => this.isLegal(move));
    }

    hasLegalMove() {
        return this.candidateMoves().some((move) => this.isLegal(move));
    }

    // Moves that follow the movement and drop rules, but may leave the own king in check.
    candidateMoves() {
        const side = this.position.sideToMove;
        return [...this.boardMoves(side), ...this.dropMoves(side)];
    }

    isLegal(move) {
        const position = this.position;
        const side = position.sideToMove;

        position.makeMove(move);

        let legal = !position.isInCheck(side);

        // Checkmating by dropping a pawn is not allowed.
        if (legal && move.drop === PAWN && position.isInCheck(opponent(side)) && !this.hasLegalMove()) {
            legal = false;
        }

        position.unmakeMove();
        return legal;
    }

    boardMoves(side) {
        const board = this.position.board;
        const moves = [];

        for (let from = 0; from < 81; from++) {
            const piece = board[from];

            if (piece === EMPTY || sideOf(piece) !== side) {
                continue;
            }

            const type = typeOf(piece);

            for (const to of this.position.reachableSquares(from)) {
                const target = board[to];

                if (target !== EMPTY && sideOf(target) === side) {
                    continue;
                }

                const mayPromote = canPromote(type)
                    && (inPromotionZone(rowOf(from), side) || inPromotionZone(rowOf(to), side));

                if (mayPromote) {
                    moves.push({ from, to, promote: true });
                }

                if (!wouldBeStuck(type, rowOf(to), side)) {
                    moves.push({ from, to, promote: false });
                }
            }
        }

        return moves;
    }

    dropMoves(side) {
        const board = this.position.board;
        const hand = this.position.hands[side];
        const moves = [];

        for (let type = PAWN; type <= ROOK; type++) {
            if (hand[type] === 0) {
                continue;
            }

            for (let to = 0; to < 81; to++) {
                if (board[to] !== EMPTY || wouldBeStuck(type, rowOf(to), side)) {
                    continue;
                }

                if (type === PAWN && this.hasPawnOnColumn(colOf(to), side)) {
                    continue;
                }

                moves.push({ drop: type, to });
            }
        }

        return moves;
    }

    // A side may not have two unpromoted pawns on the same column.
    hasPawnOnColumn(col, side) {
        const pawn = makePiece(PAWN, side);

        for (let row = 0; row < 9; row++) {
            if (this.position.board[toSquare(row, col)] === pawn) {
                return true;
            }
        }

        return false;
    }
}
