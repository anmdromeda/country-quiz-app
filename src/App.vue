<template>
  <div class="app">
    <div v-if="!loadingData && countriesData" class="game-wrapper">
      <h1
        v-if="currentView !== ViewsEnum.Presentation"
        class="game-wrapper__title"
      >
        Country quiz
      </h1>

      <div
        :class="gameWrapperClassNames"
        class="animate__animated game-wrapper__card"
      >
        <template v-if="currentView === ViewsEnum.GameBoard">
          <button
            class="game-wrapper__back-btn notranslate"
            @click="handleInGameBack"
          >
            <span class="material-icons"> arrow_back </span>
          </button>
        </template>

        <component
          :is="currentViewComponent"
          :question="question"
          :question-count="questionsCount"
          :question-count-target="target"
          :is-loading="loadingData || creatingQuestion"
          :lifes-count="lifesCount"
          :score="score"
          @on-play="currentView = ViewsEnum.ChooseGameTarget"
          @on-back="currentView = ViewsEnum.Presentation"
          @on-choose="handleChooseTarget"
          @on-next="handleNextQuestion"
          @on-confirm="handleConfirmAnswer"
          @on-try-again="handleTryAgain"
        />
      </div>
    </div>

    <div v-else-if="!loadingData && hasError" class="game-wrapper">
      <div class="game-wrapper__card">
        <h2 class="game-wrapper__card__error-title">
          Error while fetching game data
        </h2>

        <base-button
          class="game-wrapper__card__try-again-btn"
          outlined
          color="dark-blue"
          @click="getCountriesData"
          >Retry</base-button
        >
      </div>
    </div>

    <loading-game v-else />

    <footer v-show="!loadingData" class="app__footer">
      Made by
      <a
        href="https://github.com/Hvasquezdev"
        rel="noopener noreferrer"
        target="_blank"
      >
        Hector Vasquez
      </a>
      and
      <a
        href="https://github.com/angeleraser"
        rel="noopener noreferrer"
        target="_blank"
      >
        Angel Figuera
      </a>
    </footer>
  </div>
</template>

<script lang="ts">
import { Answer } from './core/domain/models/Answer';
import { countriesDataManager } from '@/features/countriesDataManager';
import { defineComponent, onMounted, watch, ref, computed } from 'vue';
import { delay, isIOSSafari } from './core/utils';
import { gameConfig } from '@/core/constants/gameConfig';
import { questionManager } from '@/features/questionManager';
import { ViewsEnum, viewTypes } from './core/constants/views';
import BaseButton from './components/BaseButton.vue';
import ChooseGameTarget from './components/ChooseGameTarget.vue';
import GameBoard from '@/components/GameBoard.vue';
import GamePresentation from './components/GamePresentation.vue';
import GameResults from './components/GameResults.vue';
import LoadingGame from './components/LoadingGame.vue';

export default defineComponent({
  name: 'App',

  components: {
    GameBoard,
    GamePresentation,
    ChooseGameTarget,
    GameResults,
    LoadingGame,
    BaseButton,
  },

  setup() {
    const score = ref<number>(0);
    const target = ref<number>(0);
    const questionsCount = ref<number>(0);
    const currentView = ref<viewTypes>(ViewsEnum.Presentation);
    const shouldShake = ref<boolean>(false);
    const lifesCount = ref<number>(gameConfig.lifes);

    const { loadingData, countriesData, getCountriesData, hasError } =
      countriesDataManager();

    const { creatingQuestion, question, initQuestionGeneration } =
      questionManager();

    const currentViewComponent = computed(() => {
      if (loadingData.value) {
        return 'loading-game';
      }

      switch (currentView.value) {
        case ViewsEnum.Presentation:
          return 'game-presentation';

        case ViewsEnum.ChooseGameTarget:
          return 'choose-game-target';

        case ViewsEnum.GameBoard:
          return 'game-board';

        case ViewsEnum.Results:
          return 'game-results';

        default:
          return 'game-presentation';
      }
    });

    const handleNextQuestion = () => {
      if (questionsCount.value === target.value || lifesCount.value === 0) {
        currentView.value = ViewsEnum.Results;
        return;
      }

      initQuestionGeneration(countriesData.value);
      questionsCount.value += 1;
    };

    const handleConfirmAnswer = (payload: Answer) => {
      if (payload.isCorrect) score.value += 1;
      else {
        handleGameWrapperShake();
        lifesCount.value -= 1;
      }
    };

    const handleChooseTarget = (val: number) => {
      target.value = val - 1;
      currentView.value = ViewsEnum.GameBoard;
    };

    const resetState = () => {
      lifesCount.value = gameConfig.lifes;
      questionsCount.value = 0;
      score.value = 0;
      target.value = 0;
      initQuestionGeneration(countriesData.value);
    };

    const handleTryAgain = () => {
      resetState();
      currentView.value = ViewsEnum.ChooseGameTarget;
    };

    const handleInGameBack = () => {
      const isConfirmed = confirm('Are you sure you want to leave?');

      if (isConfirmed) {
        resetState();
        currentView.value = ViewsEnum.ChooseGameTarget;
      }
    };

    const gameWrapperClassNames = computed(() => {
      return {
        animate__shakeX: shouldShake.value,
      };
    });

    const handleGameWrapperShake = async () => {
      shouldShake.value = true;
      if (!isIOSSafari()) window.navigator?.vibrate(200);
      await delay(500);
      shouldShake.value = false;
    };

    onMounted(() => {
      getCountriesData();
    });

    watch(loadingData, (val) => {
      if (!val && countriesData.value) {
        initQuestionGeneration(countriesData.value);
      }
    });

    return {
      creatingQuestion,
      currentView,
      gameWrapperClassNames,
      handleChooseTarget,
      handleConfirmAnswer,
      handleNextQuestion,
      handleTryAgain,
      lifesCount,
      loadingData,
      question,
      questionsCount,
      countriesData,
      resetState,
      score,
      target,
      ViewsEnum,
      getCountriesData,
      hasError,
      currentViewComponent,
      handleInGameBack,
    };
  },
});
</script>

<style lang="scss">
html,
body {
  width: 100%;
  height: 100%;
}

body {
  background-image: url('@/assets/img/png/background.png');
  background-color: $dark-purple;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
}

.app {
  align-items: center;
  display: flex;
  display: flex;
  flex-direction: column;
  font-family: $ff-popins;
  height: 100%;
  justify-content: center;
  min-height: 100vh;
  min-width: 380px;
  padding: 32px;
  width: 100%;

  .game-wrapper {
    width: 100%;
    max-width: 468px;

    &__back-btn {
      outline: none;
      background-color: transparent;
      border: none;
      padding: 0;
      color: $dark-blue;
      margin-bottom: 24px;

      .material-icons {
        font-size: 28px;
      }

      &:hover {
        cursor: pointer;
      }
    }

    &__title {
      font-size: 36px;
      font-style: normal;
      font-weight: 700;
      line-height: 54px;
      letter-spacing: 0em;
      text-align: center;
      margin-bottom: 10px;
      text-transform: uppercase;
      color: #fff;
    }

    &__card {
      padding: 32px;
      border-radius: $border-radius;
      background-color: $white;
      animation-duration: 600ms;
      position: relative;

      &__error-title {
        font-family: $ff-popins;
        font-size: $fs-m;
        font-weight: $fw-bold;
        line-height: 36px;
        text-align: center;
        color: $dark-blue-secondary;
        margin-bottom: 32px;
      }

      &__try-again-btn {
        display: block;
        margin-left: auto;
        margin-right: auto;
      }
    }
  }

  &__footer {
    color: $white;
    font-family: $ff-popins;
    font-size: $fs-s;
    text-align: center;
    margin-top: 48px;

    a {
      color: $orange;
      text-decoration: none;
      font-weight: $fw-bold;
    }
  }
}
</style>
