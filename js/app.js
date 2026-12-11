class App {
    constructor() {
        this.canvas = document.getElementById('board');
        this.statusText = document.getElementById('status');
        this.promotionDialog = document.getElementById('promotion');
        this.view = new BoardView(this.canvas);

        this.game = new Game();
        this.engine = new Engine(this.game);
        this.selection = null; // { from: square } or { drop: type }
        this.targets = []; // legal moves of the selected piece
        this.promotionMoves = []; // the promote and keep moves while the dialog is open

        this.canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
        this.promotionDialog.addEventListener('submit', (event) => this.onPromotionChosen(event.submitter.value));
        window.addEventListener('resize', () => this.onResize());

        this.onResize();
    }

    onResize() {
        this.view.resize();
        this.render();
    }

    onPointerDown(event) {
        if (this.game.result || this.game.position.sideToMove === ENGINE_SIDE) {
            return;
        }

        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const handPiece = this.view.handPieceAt(this.game.position, x, y);
        const square = this.view.squareAt(x, y);

        if (handPiece) {
            this.clickHandPiece(handPiece);
        } else if (square !== -1) {
            this.clickSquare(square);
        } else {
            this.select(null);
        }

        this.render();
    }

    clickHandPiece({ side, type }) {
        if (side !== this.game.position.sideToMove) {
            return;
        }

        if (this.selection?.drop === type) {
            this.select(null);
        } else {
            this.select({ drop: type });
        }
    }

    clickSquare(square) {
        const moves = this.targets.filter((move) => move.to === square);

        // Two moves to the same square: one promotes, one does not.
        if (moves.length === 2) {
            this.askPromotion(moves);
            return;
        }

        if (moves.length === 1) {
            this.play(moves[0]);
            return;
        }

        const piece = this.game.position.board[square];
        const isOwnPiece = piece !== EMPTY && sideOf(piece) === this.game.position.sideToMove;
        const isAlreadySelected = this.selection?.from === square;

        if (isOwnPiece && !isAlreadySelected) {
            this.select({ from: square });
        } else {
            this.select(null);
        }
    }

    select(selection) {
        this.selection = selection;

        if (!selection) {
            this.targets = [];
        } else if (selection.drop) {
            this.targets = this.game.legalMoves.filter((move) => move.drop === selection.drop);
        } else {
            this.targets = this.game.legalMoves.filter((move) => move.from === selection.from);
        }
    }

    play(move) {
        this.game.play(move);
        this.select(null);

        if (!this.game.result && this.game.position.sideToMove === ENGINE_SIDE) {
            setTimeout(() => this.playEngineMove(), 100);
        }
    }

    playEngineMove() {
        this.play(this.engine.bestMove());
        this.render();
    }

    askPromotion(moves) {
        this.promotionMoves = moves;
        this.promotionDialog.showModal();
    }

    // Runs when a dialog button is clicked. Escape closes the dialog without a move.
    onPromotionChosen(answer) {
        const promote = answer === 'promote';

        this.play(this.promotionMoves.find((move) => move.promote === promote));
        this.render();
    }

    render() {
        this.view.draw(this.game, this.selection, this.targets);
        this.statusText.textContent = this.statusMessage();
    }

    statusMessage() {
        const result = this.game.result;
        const sideName = SIDE_NAMES[this.game.position.sideToMove];

        if (result && result.winner === null) {
            return `Draw (${result.reason})`;
        }

        if (result) {
            return `${SIDE_NAMES[result.winner]} wins (${result.reason})`;
        }

        if (this.game.inCheck) {
            return `${sideName} to move, in check`;
        }

        return `${sideName} to move`;
    }
}

new App();
