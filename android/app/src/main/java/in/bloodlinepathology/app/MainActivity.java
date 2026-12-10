package in.bloodlinepathology.app;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.URLUtil;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

/**
 * Native app shell for the Bloodline Pathology website.
 *
 * The app provides its own splash screen, status bar colours, offline screen
 * and back navigation, and shows the live site inside a full-screen WebView.
 * No browser UI (address bar, tabs, menus) is ever visible, so the app feels
 * like a native app while every website update is picked up automatically.
 */
public class MainActivity extends Activity {

    private static final int REQ_FILE_CHOOSER = 1001;
    private static final int REQ_WRITE_STORAGE = 1002;

    private static final String BRAND_RED = "#DC2626";
    private static final String BRAND_RED_DARK = "#991B1B";

    private final Handler handler = new Handler(Looper.getMainLooper());

    private FrameLayout rootView;
    private WebView webView;
    private ProgressBar progressBar;
    private View splashView;
    private View errorView;
    private boolean contentRevealed;

    private ValueCallback<Uri[]> filePathCallback;

    private String pendingDownloadUrl;
    private String pendingDownloadUserAgent;
    private String pendingDownloadContentDisposition;
    private String pendingDownloadMimeType;

    private String lastFailedUrl;
    private long lastBackPressAt;
    private boolean loadHadError;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        configureWindow();
        buildLayout();
        configureWebView();
        loadStartUrl();
    }

    private void configureWindow() {
        getWindow().setStatusBarColor(Color.parseColor(BRAND_RED_DARK));
        getWindow().setNavigationBarColor(Color.parseColor(BRAND_RED_DARK));
    }

    private void buildLayout() {
        rootView = new FrameLayout(this);
        rootView.setBackgroundColor(Color.parseColor(BRAND_RED));

        webView = new WebView(this);
        webView.setBackgroundColor(Color.WHITE);
        webView.setAlpha(0f);
        rootView.addView(webView, matchParent());

        progressBar = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progressBar.setMax(100);
        progressBar.setProgressTintList(ColorStateList.valueOf(Color.parseColor(BRAND_RED)));
        progressBar.setVisibility(View.GONE);
        FrameLayout.LayoutParams progressParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(3), Gravity.TOP);
        rootView.addView(progressBar, progressParams);

        errorView = buildErrorView();
        errorView.setVisibility(View.GONE);
        rootView.addView(errorView, matchParent());

        splashView = buildSplashView();
        rootView.addView(splashView, matchParent());

        setContentView(rootView);

        handler.postDelayed(this::revealContent, 4000);
    }

    private FrameLayout.LayoutParams matchParent() {
        return new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT);
    }

    private View buildSplashView() {
        FrameLayout splash = new FrameLayout(this);
        splash.setBackgroundColor(Color.parseColor(BRAND_RED));

        LinearLayout column = new LinearLayout(this);
        column.setOrientation(LinearLayout.VERTICAL);
        column.setGravity(Gravity.CENTER_HORIZONTAL);

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.ic_splash_logo);
        column.addView(logo, new LinearLayout.LayoutParams(dp(120), dp(120)));

        TextView name = new TextView(this);
        name.setText(R.string.app_name);
        name.setTextColor(Color.WHITE);
        name.setTextSize(20);
        name.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams nameParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        nameParams.topMargin = dp(20);
        column.addView(name, nameParams);

        splash.addView(column, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER));
        return splash;
    }

    private View buildErrorView() {
        FrameLayout overlay = new FrameLayout(this);
        overlay.setBackground(new GradientDrawable(
                GradientDrawable.Orientation.TL_BR,
                new int[]{
                        Color.parseColor(BRAND_RED),
                        Color.parseColor(BRAND_RED_DARK),
                        Color.parseColor("#7F1D1D")
                }));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setPadding(dp(24), dp(28), dp(24), dp(28));
        GradientDrawable cardBackground = new GradientDrawable();
        cardBackground.setColor(Color.WHITE);
        cardBackground.setCornerRadius(dp(20));
        card.setBackground(cardBackground);

        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.ic_blood_drop_red);
        card.addView(logo, new LinearLayout.LayoutParams(dp(64), dp(64)));

        TextView title = new TextView(this);
        title.setText(R.string.offline_title);
        title.setTextColor(Color.parseColor("#111827"));
        title.setTextSize(20);
        title.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams titleParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        titleParams.topMargin = dp(12);
        card.addView(title, titleParams);

        TextView subtitle = new TextView(this);
        subtitle.setText(R.string.app_name);
        subtitle.setTextColor(Color.parseColor("#6B7280"));
        subtitle.setTextSize(13);
        subtitle.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams subtitleParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        subtitleParams.topMargin = dp(2);
        card.addView(subtitle, subtitleParams);

        TextView body = new TextView(this);
        body.setText(R.string.offline_message);
        body.setTextColor(Color.parseColor("#374151"));
        body.setTextSize(14);
        body.setGravity(Gravity.CENTER);
        body.setLineSpacing(dp(2), 1f);
        LinearLayout.LayoutParams bodyParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        bodyParams.topMargin = dp(20);
        card.addView(body, bodyParams);

        TextView hindi = new TextView(this);
        hindi.setText(R.string.offline_message_hindi);
        hindi.setTextColor(Color.parseColor("#6B7280"));
        hindi.setTextSize(13);
        hindi.setGravity(Gravity.CENTER);
        LinearLayout.LayoutParams hindiParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        hindiParams.topMargin = dp(8);
        card.addView(hindi, hindiParams);

        Button retry = new Button(this);
        retry.setText(R.string.try_again);
        retry.setAllCaps(false);
        retry.setTextSize(15);
        retry.setTextColor(Color.WHITE);
        retry.setBackgroundTintList(ColorStateList.valueOf(Color.parseColor(BRAND_RED)));
        retry.setOnClickListener(view -> retryLastUrl());
        LinearLayout.LayoutParams retryParams = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, dp(52));
        retryParams.topMargin = dp(24);
        card.addView(retry, retryParams);

        FrameLayout.LayoutParams cardParams = new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.WRAP_CONTENT,
                Gravity.CENTER);
        cardParams.leftMargin = dp(24);
        cardParams.rightMargin = dp(24);
        overlay.addView(card, cardParams);
        return overlay;
    }

    private void retryLastUrl() {
        hideErrorView();
        String url = lastFailedUrl;
        if (url == null || url.isEmpty()) {
            url = getString(R.string.web_url);
        }
        webView.loadUrl(url);
    }

    private void showErrorView(String failedUrl) {
        lastFailedUrl = failedUrl;
        errorView.setVisibility(View.VISIBLE);
        revealContent();
    }

    private void hideErrorView() {
        errorView.setVisibility(View.GONE);
    }

    private void revealContent() {
        if (contentRevealed) {
            return;
        }
        contentRevealed = true;

        webView.animate().alpha(1f).setDuration(220).start();

        final View splash = splashView;
        splashView = null;
        if (splash != null) {
            splash.animate().alpha(0f).setDuration(220).withEndAction(() -> {
                if (splash.getParent() != null) {
                    rootView.removeView(splash);
                }
            }).start();
        }
    }

    private void configureWebView() {
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setUseWideViewPort(true);
        settings.setLoadWithOverviewMode(true);
        settings.setSupportZoom(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        String versionName = "1.0";
        try {
            versionName = getPackageManager()
                    .getPackageInfo(getPackageName(), 0).versionName;
        } catch (Exception ignored) {
            // Fall back to the default marker above.
        }
        settings.setUserAgentString(settings.getUserAgentString()
                + " BloodlinePathologyApp/" + versionName);

        CookieManager cookies = CookieManager.getInstance();
        cookies.setAcceptCookie(true);
        cookies.setAcceptThirdPartyCookies(webView, true);

        webView.setWebViewClient(new AppWebViewClient());
        webView.setWebChromeClient(new AppWebChromeClient());
        webView.setDownloadListener(this::startDownload);
    }

    private void loadStartUrl() {
        Uri data = getIntent() != null ? getIntent().getData() : null;
        if (data != null && isHttpUrl(data)) {
            webView.loadUrl(data.toString());
        } else {
            webView.loadUrl(getString(R.string.web_url));
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        Uri data = intent != null ? intent.getData() : null;
        if (data != null && isHttpUrl(data) && webView != null) {
            webView.loadUrl(data.toString());
        }
    }

    private boolean isHttpUrl(Uri uri) {
        String scheme = uri.getScheme();
        return scheme != null
                && (scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"));
    }

    /**
     * Any http(s) link stays inside the WebView so login sessions, payments and
     * callbacks never leave the app. Native schemes (mailto, tel, upi, whatsapp,
     * intent, ...) are handed to the matching installed app.
     */
    private boolean routeUri(Uri uri) {
        if (uri == null || uri.getScheme() == null) {
            return false;
        }
        if (isHttpUrl(uri)) {
            return false;
        }
        openExternally(uri);
        return true;
    }

    private void openExternally(Uri uri) {
        try {
            Intent intent;
            if ("intent".equalsIgnoreCase(uri.getScheme())) {
                intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
            } else {
                intent = new Intent(Intent.ACTION_VIEW, uri);
            }
            startActivity(intent);
        } catch (Exception exception) {
            Toast.makeText(this, R.string.no_app_for_link, Toast.LENGTH_SHORT).show();
        }
    }

    private class AppWebViewClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return routeUri(request.getUrl());
        }

        @Override
        @SuppressWarnings("deprecation")
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return routeUri(Uri.parse(url));
        }

        @Override
        public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
            loadHadError = false;
        }

        @Override
        public void onPageFinished(WebView view, String url) {
            if (!loadHadError && url != null && url.startsWith("http")) {
                hideErrorView();
            }
            handler.postDelayed(MainActivity.this::revealContent, 120);
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) {
                loadHadError = true;
                showErrorView(request.getUrl().toString());
            }
        }

        @Override
        @SuppressWarnings("deprecation")
        public void onReceivedError(WebView view, int errorCode, String description, String failingUrl) {
            // Older WebViews report sub-resource failures here too; only show
            // the full-screen error when the page itself failed to load.
            if (failingUrl != null && failingUrl.equals(view.getUrl())) {
                loadHadError = true;
                showErrorView(failingUrl);
            }
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            Toast.makeText(MainActivity.this, R.string.reloading, Toast.LENGTH_SHORT).show();
            recreate();
            return true;
        }
    }

    private class AppWebChromeClient extends WebChromeClient {
        @Override
        public void onProgressChanged(WebView view, int newProgress) {
            progressBar.setProgress(newProgress);
            progressBar.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
        }

        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback,
                                         FileChooserParams params) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(null);
            }
            filePathCallback = callback;
            try {
                startActivityForResult(params.createIntent(), REQ_FILE_CHOOSER);
                return true;
            } catch (Exception exception) {
                filePathCallback = null;
                return false;
            }
        }
    }

    private void startDownload(String url, String userAgent, String contentDisposition,
                               String mimeType, long contentLength) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M
                && Build.VERSION.SDK_INT <= Build.VERSION_CODES.P
                && checkSelfPermission(android.Manifest.permission.WRITE_EXTERNAL_STORAGE)
                != PackageManager.PERMISSION_GRANTED) {
            pendingDownloadUrl = url;
            pendingDownloadUserAgent = userAgent;
            pendingDownloadContentDisposition = contentDisposition;
            pendingDownloadMimeType = mimeType;
            requestPermissions(
                    new String[]{android.Manifest.permission.WRITE_EXTERNAL_STORAGE},
                    REQ_WRITE_STORAGE);
            return;
        }
        enqueueDownload(url, userAgent, contentDisposition, mimeType);
    }

    private void enqueueDownload(String url, String userAgent, String contentDisposition,
                                 String mimeType) {
        try {
            String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setMimeType(mimeType);
            request.setTitle(fileName);
            request.setDescription(getString(R.string.app_name));
            request.setNotificationVisibility(
                    DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);

            String cookie = CookieManager.getInstance().getCookie(url);
            if (cookie != null) {
                request.addRequestHeader("Cookie", cookie);
            }
            if (userAgent != null) {
                request.addRequestHeader("User-Agent", userAgent);
            }

            DownloadManager manager =
                    (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) {
                throw new IllegalStateException("No download manager");
            }
            manager.enqueue(request);
            Toast.makeText(this, R.string.download_started, Toast.LENGTH_SHORT).show();
        } catch (Exception exception) {
            openExternally(Uri.parse(url));
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions,
                                           int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_WRITE_STORAGE) {
            return;
        }
        if (grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED
                && pendingDownloadUrl != null) {
            enqueueDownload(pendingDownloadUrl, pendingDownloadUserAgent,
                    pendingDownloadContentDisposition, pendingDownloadMimeType);
        } else {
            Toast.makeText(this, R.string.download_failed, Toast.LENGTH_SHORT).show();
        }
        pendingDownloadUrl = null;
        pendingDownloadUserAgent = null;
        pendingDownloadContentDisposition = null;
        pendingDownloadMimeType = null;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        if (requestCode == REQ_FILE_CHOOSER) {
            if (filePathCallback != null) {
                filePathCallback.onReceiveValue(
                        WebChromeClient.FileChooserParams.parseResult(resultCode, data));
                filePathCallback = null;
            }
            return;
        }
        super.onActivityResult(requestCode, resultCode, data);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) {
            webView.goBack();
            return;
        }
        long now = System.currentTimeMillis();
        if (now - lastBackPressAt < 2000) {
            super.onBackPressed();
            return;
        }
        lastBackPressAt = now;
        Toast.makeText(this, R.string.press_back_again, Toast.LENGTH_SHORT).show();
    }

    @Override
    protected void onPause() {
        if (webView != null) {
            webView.onPause();
        }
        CookieManager.getInstance().flush();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
