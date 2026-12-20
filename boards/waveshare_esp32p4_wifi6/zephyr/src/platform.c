/* SPDX-License-Identifier: MPL-2.0 */
/* Minimal Zephyr platform; unsupported hardware reports an explicit VM error.
 * Interface pattern follows the existing speccy88/uno-q-microblocks port. */
#include "vm/interp.h"

// Primitive indices are encoded in previously saved P4 programs.
_Static_assert(IOPrims == 3 && SensorPrims == 4 && SoundPrims == 21,
               "SmallVM primitive indices changed");
_Static_assert(JSONPrims == 22 && ClockPrims == 23 && StepPrims == 24 &&
               StoragePrims == 25 && EyesPrims == 26 && PosePrims == 27,
               "P4 compiler and runtime extension indices must match");

#include <stdlib.h>
#include <string.h>

int useTFT, mbDisplayColor, resetDoubleTap, wifiActive, isCodingBox, isSpringbotGold;
int BLE_allowShutdown, BLE_connected_to_IDE, bleRunning;
char BLE_ThreeLetterID[4] = "---";
const char *boardType(void) { return "Waveshare ESP32-P4 WIFI6 Zephyr"; }
void consolePrint(const char *s) { (void)s; }
void consoleReportNum(const char *s, int n) { (void)s; (void)n; }
extern void p4_image_message(int,int,char *);
extern void p4_media_message(int,int,char *);
#include "neural_backend.h"
#include "kws_backend.h"
#include "storage_protocol.h"
#include <zephyr/kernel.h>
#include "neural_primitives.h"
#include "eyes_backend.h"
#include "pose_camera.h"
#include "camera_tuning.h"
#include "serial_speed.h"
#if defined(CONFIG_P4_HOSTED)
#include "hosted_server.h"
#include "network_backend.h"
#endif
void processFileMessage(int t, int n, char *p) { p4_image_message(t,n,p);p4_media_message(t,n,p);p4_nn_message(t,n,p);
p4_pose_message(t,n,p);
p4_pose_camera_message(t,n,p);
p4_camera_tuning_message(t,n,p);
p4_serial_speed_message(t,n,p);
mb_storage_protocol_message(t,n,p,k_uptime_get());
#if defined(CONFIG_P4_HOSTED)
p4_network_message(t,n,p);
#endif
}
void stopPWM(void) {  }
void stopServos(void) {}
void stopTone(void) {  }
void resetRadio(void) {}
void turnOffInternalNeoPixels(void) {}
void tftClear(void) {}
void tftInit(void) {}
void updateMicrobitDisplay(void) {}
void restartSerial(void) {}
void BLE_start(void) {}
void BLE_stop(void) {}
void BLE_setEnabled(int n) { (void)n; }
int BLE_isEnabled(void) { return 0; }
int displayIsActive(void) { return 0; }
void getMACAddress(uint8 *p) { memset(p, 0, 6); }
OBJ primHexToInt(int n, OBJ *a) {
    if (n < 1) return fail(notEnoughArguments);
    if (!IS_TYPE(a[0], StringType)) return fail(needsStringError);
    return int2obj(strtol(obj2str(a[0]), 0, 16));
}
OBJ primButtonA(OBJ *a) { (void)a; return fail(primitiveNotImplemented); }
OBJ primButtonB(OBJ *a) { (void)a; return fail(primitiveNotImplemented); }
#define DISABLED_A(name) OBJ name(OBJ *a) { (void)a; return fail(primitiveNotImplemented); }
#define DISABLED_N(name) OBJ name(int n, OBJ *a) { (void)n; (void)a; return fail(primitiveNotImplemented); }
#define DISABLED_V(name) void name(OBJ *a) { (void)a; fail(primitiveNotImplemented); }
DISABLED_N(primMBDisplay) DISABLED_N(primMBEnableDisplay)
DISABLED_N(primMBPlot) DISABLED_N(primMBUnplot) DISABLED_N(primMBDrawShape) DISABLED_N(primMBShapeForLetter)
DISABLED_N(primMBTiltX) DISABLED_N(primMBTiltY) DISABLED_N(primMBTiltZ) DISABLED_N(primMBTemp)
OBJ primMBDisplayOff(int n, OBJ *a) { (void)n; (void)a; return falseObj; }
void primSetUserLED(OBJ *a) { if (a && a[0] != falseObj) fail(primitiveNotImplemented); }
#define OMIT(name) void name(void) {}
OMIT(addDisplayPrims) OMIT(addFilePrims) OMIT(addMiscPrims)
OMIT(addNetPrims) OMIT(addBLEPrims) OMIT(addRadioPrims)
OMIT(addSerialPrims) OMIT(addTFTPrims) OMIT(addHIDPrims) OMIT(addOneWirePrims)
OMIT(addCameraPrims) OMIT(addEncoderPrims) OMIT(addSDCardPrims) OMIT(addElecfreaksPrims)
OMIT(addElecfreaksSensorPrims) OMIT(addSoundPrims)


#include <zephyr/kernel.h>
#include <zephyr/drivers/uart.h>
#include <zephyr/sys/ring_buffer.h>
#include "image_store.h"
#include "camera_backend.h"
#include "audio_backend.h"
#include "audio_store.h"
#include "discovery_backend.h"
#include "ppa_backend.h"
#include "whistle_backend.h"
#include "result_store.h"
#if !defined(CONFIG_P4_HOSTED)
static const struct device *const serial=DEVICE_DT_GET(DT_NODELABEL(uart0));
RING_BUF_DECLARE(input,8192);
static void rx_isr(const struct device *dev,void *arg){
    (void)arg;
    uart_irq_update(dev);
    while(uart_irq_is_pending(dev)) {
        if(!uart_irq_rx_ready(dev))break;
        unsigned char data[64];int n=uart_fifo_read(dev,data,sizeof(data));
        if(n>0)ring_buf_put(&input,data,n);else break;
    }
}
#endif
void hardwareInit(void){
    initTasks();
    p4_audio_init();
    p4_nn_init();
    p4_kws_init();
    p4_discovery_init();
    p4_eyes_init();
#if defined(CONFIG_P4_HOSTED)
    p4_transport_init();p4_network_init();
#else
    if(device_is_ready(serial)){uart_irq_callback_user_data_set(serial,rx_isr,NULL);uart_irq_rx_enable(serial);}
#endif
}
uint32 microsecs(void){return (uint32)k_ticks_to_us_floor64(k_uptime_ticks());}
uint32 millisecs(void){return (uint32)k_uptime_get();}
uint64 totalMicrosecs(void){return k_ticks_to_us_floor64(k_uptime_ticks());}
uint32 seconds(void){return (uint32)(k_uptime_get()/1000);}
void handleMicosecondClockWrap(void){}
void smallvmDelay(unsigned long ms){k_sleep(K_MSEC(ms));}
void lightSleep(int ms){if(ms>0)smallvmDelay(ms);}
void deepSleep(int secs){(void)secs;fail(primitiveNotImplemented);}
#if defined(CONFIG_P4_HOSTED)
int recvBytes(uint8 *dst,int n){return p4_transport_recv(dst,n);}
int sendBytes(uint8 *src,int start,int end){return p4_transport_send(src,start,end);}
#else
int recvBytes(uint8 *dst,int n){return n>0?ring_buf_get(&input,dst,n):0;}
int sendBytes(uint8 *src,int start,int end){if(start<0||end<start)return 0;for(int i=start;i<end;i++)uart_poll_out(serial,src[i]);return end-start;}
#endif
int pinCount(void){return 0;}
OBJ primDigitalPins(OBJ *a){(void)a;return zeroObj;}
OBJ primAnalogPins(OBJ *a){(void)a;return zeroObj;}
OBJ primDigitalRead(int n,OBJ *a){(void)n;(void)a;return fail(primitiveNotImplemented);}
void primDigitalSet(int pin,int state){(void)pin;(void)state;fail(primitiveNotImplemented);}
void primDigitalWrite(OBJ *a){(void)a;fail(primitiveNotImplemented);}
void turnOffPins(void){}
OBJ primI2cGet(OBJ *a){(void)a;return fail(primitiveNotImplemented);}
OBJ primI2cSet(OBJ *a){(void)a;return fail(primitiveNotImplemented);}
OBJ primSPISend(OBJ *a){(void)a;return fail(primitiveNotImplemented);}
OBJ primSPIRecv(OBJ *a){(void)a;return fail(primitiveNotImplemented);}
OBJ primAnalogRead(int n,OBJ *a){(void)n;(void)a;return fail(primitiveNotImplemented);}
void primAnalogWrite(OBJ *a){(void)a;fail(primitiveNotImplemented);}
void boardInit(void){}
extern void addJSONPrims(void);
#include "primitives.h"
#include "storage_primitives.h"
void boardAddPrims(void){addJSONPrims();addClockPrims();addStepPrims();addStoragePrims();addEyesPrims();addPosePrims();}
// v430 no longer calls boardIDEConnectionChanged. Track the falling edge
// from the regular VM-thread poll so a disconnect releases pending transfers.
void boardPoll(void)
{
    static int was_connected;
    int connected = ideConnected();
    if (was_connected && !connected) {
        p4_camera_tuning_reset();
        p4_pose_camera_reset(true);
        mb_storage_protocol_reset();
        p4_pose_reset();
    }
    was_connected = connected;
}
void boardStopAll(void){p4_camera_tuning_reset();p4_pose_camera_reset(true);p4_eyes_stop();p4_pose_reset();mb_storage_stop();mb_automation_stop();p4_kws_cancel();p4_ppa_cancel();p4_discovery_cancel();p4_nn_cancel();p4_whistle_cancel();camera_discard();image_release_all();p4_audio_discard();audio_release_all();media_clear();}
int boardStartAtBoot(void){return true;}
