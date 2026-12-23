import webview from '@ohos.web.webview';
import pasteboard from '@ohos.pasteboard';
import promptAction from '@ohos.promptAction';
import hilog from '@ohos.hilog';

const DOMAIN: number = 0x5B1A;
const TAG: string = 'SaibankanIndex';

class OhosBridge {
  shareText(text: string): void {
    try {
      const data: pasteboard.PasteData = pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, text);
      pasteboard.getSystemPasteboard().setPasteData(data).then(() => {
        promptAction.showToast({ message: '战绩已复制', duration: 1800 });
      }).catch((err: Error) => {
        hilog.warn(DOMAIN, TAG, 'setPasteData failed: %{public}s', err.message);
      });
    } catch (err) {
      hilog.warn(DOMAIN, TAG, 'shareText failed');
    }
  }
}

@Entry
@Component
struct Index {
  controller: webview.WebviewController = new webview.WebviewController();
  bridge: OhosBridge = new OhosBridge();
  private exitArmed: boolean = false;
  private exitTimer: number = 0;

  aboutToDisappear(): void {
    try {
      this.controller.deleteJavaScriptRegister('ohosBridge');
    } catch (err) {
      hilog.warn(DOMAIN, TAG, 'deleteJavaScriptRegister failed');
    }
  }

  onBackPress(): boolean {
    if (this.controller.accessBackward()) {
      this.controller.backward();
      return true;
    }
    if (this.exitArmed) {
      this.exitArmed = false;
      clearTimeout(this.exitTimer);
      return false;
    }
    this.exitArmed = true;
    promptAction.showToast({ message: '再按一次返回退出', duration: 1500 });
    this.exitTimer = setTimeout(() => {
      this.exitArmed = false;
    }, 1800);
    return true;
  }

  build() {
    Stack() {
      Web({ src: $rawfile('baka/saibankan/index.html'), controller: this.controller })
        .javaScriptAccess(true)
        .domStorageAccess(true)
        .fileAccess(true)
        .imageAccess(true)
        .onlineImageAccess(false)
        .zoomAccess(false)
        .databaseAccess(true)
        .mixedMode(MixedMode.None)
        .overScrollMode(OverScrollMode.NEVER)
        .onControllerAttached(() => {
          try {
            this.controller.registerJavaScriptProxy(this.bridge, 'ohosBridge', ['shareText']);
          } catch (err) {
            hilog.warn(DOMAIN, TAG, 'registerJavaScriptProxy failed');
          }
          hilog.info(DOMAIN, TAG, 'onControllerAttached');
        })
        .onLoadIntercept((event) => {
          const url: string = event.data.getRequestUrl();
          // Local resources only; block ads, analytics and external links.
          if (url.startsWith('resource://') || url.startsWith('about:') ||
              url.startsWith('data:') || url.startsWith('blob:') ||
              url.startsWith('javascript:')) {
            return false;
          }
          hilog.info(DOMAIN, TAG, 'blocked navigation: %{public}s', url.slice(0, 120));
          return true;
        })
        .onErrorReceive((event) => {
          const err = event.error;
          hilog.error(DOMAIN, TAG, 'web error: %{public}s', err.getErrorInfo());
        })
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#22160E')
    .expandSafeArea([SafeAreaType.SYSTEM], [SafeAreaEdge.TOP, SafeAreaEdge.BOTTOM])
  }
}
