import { common } from '@kit.AbilityKit';
import { webview } from '@kit.ArkWeb';
import { assetPath, GALLERY_URL, isLocalUrl, LocalResources } from '../platform/LocalResources';

const ATTRIBUTION_LINKS: string[] = [
  'https://github.com/finktheartist/pixel-worlds',
  'https://x.com/crtvTeknologist',
  'https://www.instagram.com/finktheartist/'
];
const WORLDS: string[] = ['keep', 'round', 'hoard', 'sage', 'raven', 'sigil'];

@Entry
@Component
struct Index {
  private controller: webview.WebviewController = new webview.WebviewController();
  private resources: LocalResources | undefined = undefined;
  private gallerySelection: string = '';
  @State private showBack: boolean = false;
  @State private showError: boolean = false;

  aboutToAppear(): void {
    const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
    this.resources = new LocalResources(context.resourceManager);
  }

  private handleNavigation(request: WebResourceRequest): boolean {
    const url = request.getRequestUrl();
    if (isLocalUrl(url) || url === 'about:blank') return false;
    if (request.isMainFrame() && request.isRequestGesture() && ATTRIBUTION_LINKS.includes(url)) {
      const context = this.getUIContext().getHostContext() as common.UIAbilityContext;
      context.openLink(url, { appLinkingOnly: false }).catch(() => {
        this.getUIContext().getPromptAction().showToast({ message: $r('app.string.link_unavailable') });
      });
    }
    return true;
  }

  private updatePage(url: string): void {
    const path = assetPath(url);
    const world = path.split('/')[0];
    this.showBack = WORLDS.includes(world) || path === 'LICENSE.txt';
    if (WORLDS.includes(world)) this.gallerySelection = world;
    this.showError = false;
  }

  private openGallery(): void {
    this.showError = false;
    const suffix = this.gallerySelection === '' ? '' : '#' + this.gallerySelection;
    try {
      this.controller.loadUrl(GALLERY_URL + suffix);
    } catch (_) {
      this.showError = true;
    }
  }

  onBackPress(): boolean {
    if (!this.showBack) return false;
    this.openGallery();
    return true;
  }

  build() {
    Column() {
      if (this.showBack) {
        Row() {
          Button($r('app.string.back_to_gallery'), { type: ButtonType.Capsule, stateEffect: true })
            .fontSize(13)
            .fontColor('#30261B')
            .backgroundColor('#F9F1E3')
            .border({ width: 1, color: '#D5C5AE' })
            .onClick(() => this.openGallery())
        }
        .width('100%')
        .height(48)
        .padding({ left: 20 })
        .backgroundColor('#EFE8D8')
      }
      Stack({ alignContent: Alignment.Center }) {
        Web({ src: GALLERY_URL, controller: this.controller })
          .width('100%')
          .height('100%')
          .javaScriptAccess(true)
          .fileAccess(false)
          .domStorageAccess(false)
          .mixedMode(MixedMode.None)
          .multiWindowAccess(false)
          .onInterceptRequest((event: OnInterceptRequestEvent) => {
            return this.resources ? this.resources.respond(event.request) : null;
          })
          .onLoadIntercept((event: OnLoadInterceptEvent) => this.handleNavigation(event.data))
          .onPageBegin((event: OnPageBeginEvent) => this.updatePage(event.url))
          .onErrorReceive((event: OnErrorReceiveEvent) => {
            if (event.request.isMainFrame()) this.showError = true;
          })
          .onHttpErrorReceive((event: OnHttpErrorReceiveEvent) => {
            if (event.request.isMainFrame()) this.showError = true;
          })
          .onRenderExited(() => { this.showError = true; })
        if (this.showError) {
          Column({ space: 16 }) {
            Text($r('app.string.load_error')).fontSize(16).fontColor('#30261B')
            Button($r('app.string.back_to_gallery')).onClick(() => this.openGallery())
          }
          .width('100%')
          .height('100%')
          .justifyContent(FlexAlign.Center)
          .backgroundColor('#EFE8D8')
        }
      }
      .width('100%')
      .layoutWeight(1)
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#EFE8D8')
  }
}
