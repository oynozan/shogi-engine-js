class Game {
    constructor() {
        this.position = new Position();
        this.moveGenerator = new MoveGenerator(this.position);
        this.history = []; // { move, side, gaveCheck } for every move played
        this.positionKeys = [this.position.key()];

        this.update();
    }

    play(move) {
        const side = this.position.sideToMove;

        this.position.makeMove(move);

        this.history.push({
            move,
            side,
            gaveCheck: this.position.isInCheck(opponent(side)),
        });
        this.positionKeys.push(this.position.key());

        this.update();
    }

    lastMove() {
        return this.history.at(-1)?.move;
    }

    // Sets legalMoves, inCheck and result. result is null while the game goes on,
    // otherwise { winner, reason } with winner null for a draw.
    update() {
        const side = this.position.sideToMove;

        this.legalMoves = this.moveGenerator.legalMoves();
        this.inCheck = this.position.isInCheck(side);

        if (this.legalMoves.length === 0) {
            this.result = {
                winner: opponent(side),
                reason: this.inCheck ? 'checkmate' : 'no legal moves',
            };
        } else {
            this.result = this.repetitionResult();
        }
    }

    // The same position four times is a draw, unless one side gave check
    // with every move since the position first appeared. That side loses.
    repetitionResult() {
        const currentKey = this.positionKeys.at(-1);
        const count = this.positionKeys.filter((key) => key === currentKey).length;

        if (count < 4) {
            return null;
        }

        const firstSeen = this.positionKeys.indexOf(currentKey);
        const movesSince = this.history.slice(firstSeen);

        for (const side of [SENTE, GOTE]) {
            const alwaysChecked = movesSince
                .filter((entry) => entry.side === side)
                .every((entry) => entry.gaveCheck);

            if (alwaysChecked) {
                return {
                    winner: opponent(side),
                    reason: `perpetual check by ${SIDE_NAMES[side]}`,
                };
            }
        }

        return { winner: null, reason: 'repetition' };
    }
}
