const ENGINE_SIDE = GOTE;
const DEPTH = 3;
const MATE_SCORE = 10000;

const PIECE_VALUES = {
    [PAWN]: 1,
    [LANCE]: 3,
    [KNIGHT]: 4,
    [SILVER]: 5,
    [GOLD]: 6,
    [BISHOP]: 8,
    [ROOK]: 10,
    [KING]: 0,
    [PRO_PAWN]: 6,
    [PRO_LANCE]: 6,
    [PRO_KNIGHT]: 6,
    [PRO_SILVER]: 6,
    [HORSE]: 10,
    [DRAGON]: 12,
};

class Engine {
    constructor(game) {
        this.game = game;
    }

    bestMove() {
        const position = this.game.position;
        const shuffled = this.game.legalMoves.slice().sort(() => Math.random() - 0.5);
        const moves = this.orderMoves(shuffled);

        let bestScore = -Infinity;
        let bestMove = null;

        for (const move of moves) {
            position.makeMove(move);
            const score = this.minimax(DEPTH - 1, bestScore, Infinity, false);
            position.unmakeMove();

            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }

        return bestMove;
    }

    minimax(depth, alpha, beta, isMaximizing) {
        if (depth === 0) {
            return this.evaluate();
        }

        const position = this.game.position;
        const moves = this.orderMoves(this.game.moveGenerator.legalMoves());

        if (moves.length === 0) {
            return isMaximizing ? -MATE_SCORE : MATE_SCORE;
        }

        if (isMaximizing) {
            let bestScore = -Infinity;

            for (const move of moves) {
                position.makeMove(move);
                const score = this.minimax(depth - 1, alpha, beta, false);
                position.unmakeMove();

                bestScore = Math.max(score, bestScore);
                alpha = Math.max(alpha, bestScore);

                if (alpha >= beta) {
                    break;
                }
            }

            return bestScore;
        } else {
            let bestScore = Infinity;

            for (const move of moves) {
                position.makeMove(move);
                const score = this.minimax(depth - 1, alpha, beta, true);
                position.unmakeMove();

                bestScore = Math.min(score, bestScore);
                beta = Math.min(beta, bestScore);

                if (alpha >= beta) {
                    break;
                }
            }

            return bestScore;
        }
    }

    orderMoves(moves) {
        const board = this.game.position.board;
        const captureValue = (move) => PIECE_VALUES[typeOf(board[move.to])] ?? 0;

        return moves.sort((a, b) => captureValue(b) - captureValue(a));
    }

    evaluate() {
        const position = this.game.position;
        let score = 0;

        for (let square = 0; square < 81; square++) {
            const piece = position.board[square];

            if (piece === EMPTY) {
                continue;
            }

            const value = PIECE_VALUES[typeOf(piece)];
            score += sideOf(piece) === ENGINE_SIDE ? value : -value;
        }

        for (let type = PAWN; type <= ROOK; type++) {
            score += position.hands[ENGINE_SIDE][type] * PIECE_VALUES[type];
            score -= position.hands[opponent(ENGINE_SIDE)][type] * PIECE_VALUES[type];
        }

        return score;
    }
}
